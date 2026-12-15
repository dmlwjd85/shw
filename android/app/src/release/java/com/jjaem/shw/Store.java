package com.jjaem.shw;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import com.android.billingclient.api.*;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.function.Consumer;
import org.json.JSONArray;
import org.json.JSONObject;

import static com.android.billingclient.api.BillingClient.BillingResponseCode.*;
import static com.android.billingclient.api.BillingClient.ProductType.INAPP;

/** Non-consumable Play products. Purchase tokens never cross the WebView bridge. */
@CapacitorPlugin(name = "PlayStore")
public final class Store extends Plugin {
    static void register(MainActivity activity) {
        activity.registerPlugin(Store.class);
    }

    private final Handler main = new Handler(Looper.getMainLooper());
    private final Set<String> ids = new LinkedHashSet<>();
    private static final String COLLECTION = "shw.collection.v1";
    private BillingClient client;
    private SharedPreferences cache;
    private PluginCall current;

    @Override
    public void load() {
        cache = getContext().getSharedPreferences("play-entitlements", Context.MODE_PRIVATE);
        try (InputStream file = getContext().getAssets().open("public/play-products.json");
             Scanner scanner = new Scanner(file, StandardCharsets.UTF_8.name())) {
            JSONObject catalog = new JSONObject(scanner.useDelimiter("\\A").next());
            if (!getContext().getPackageName().equals(catalog.getString("packageName"))) return;
            JSONArray products = catalog.getJSONArray("products");
            for (int i = 0; i < products.length(); i++) {
                JSONObject p = products.getJSONObject(i);
                if (!INAPP.equals(p.getString("type")) || p.getBoolean("consumable")) return;
                ids.add(p.getString("productId"));
            }
        } catch (Exception invalidCatalog) {
            return;
        }
        if (ids.size() != 6 || !ids.contains(COLLECTION)) return;
        client = BillingClient.newBuilder(getContext())
            .setListener((result, purchases) -> {
                // An event only prompts a fresh Play query. It never grants a pack.
                int code = result.getResponseCode();
                String status = code == OK || code == ITEM_ALREADY_OWNED ? "changed"
                    : code == USER_CANCELED ? "cancelled" : "failed";
                notifyListeners("purchaseUpdate", new JSObject().put("status", status));
            })
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
    }

    // Serialize queries and discard callbacks belonging to a timed-out request.
    private void begin(PluginCall call, Runnable task) {
        main.post(() -> {
            if (client == null || current != null) {
                call.reject("Google Play unavailable");
                return;
            }
            current = call;
            main.postDelayed(() -> {
                if (current == call) fail(call, "TIMEOUT");
            }, 30000);
            if (client.isReady()) {
                task.run();
                return;
            }
            client.startConnection(new BillingClientStateListener() {
                @Override public void onBillingSetupFinished(BillingResult result) {
                    main.post(() -> {
                        if (current != call) return;
                        if (result.getResponseCode() == OK) task.run();
                        else fail(call, "UNAVAILABLE");
                    });
                }
                @Override public void onBillingServiceDisconnected() {
                    // The next request reconnects. Never treat lost connectivity as a refund.
                }
            });
        });
    }

    private void fail(PluginCall call, String code) {
        if (current != call) return;
        current = null;
        call.reject("Play Billing", code);
    }

    private void finish(PluginCall call, JSObject value) {
        if (current != call) return;
        current = null;
        call.resolve(value);
    }

    @PluginMethod
    public void cached(PluginCall call) {
        Set<String> last = new HashSet<>(cache.getStringSet("owned", Collections.emptySet()));
        last.retainAll(ids);
        call.resolve(new JSObject().put("owned", new JSArray(last)));
    }

    private void query(PluginCall call, Consumer<List<Purchase>> success) {
        QueryPurchasesParams params = QueryPurchasesParams.newBuilder().setProductType(INAPP).build();
        client.queryPurchasesAsync(params, (result, purchases) -> main.post(() -> {
            if (current != call) return;
            if (result.getResponseCode() != OK) {
                fail(call, "UNAVAILABLE");
                return;
            }
            List<Purchase> valid = new ArrayList<>();
            for (Purchase p : purchases) {
                if (getContext().getPackageName().equals(p.getPackageName())
                    && !p.getPurchaseToken().isEmpty() && !p.getProducts().isEmpty()
                    && ids.containsAll(p.getProducts())) valid.add(p);
            }
            success.accept(valid);
        }));
    }

    @PluginMethod
    public void sync(PluginCall call) {
        begin(call, () -> query(call, purchases -> reconcile(call, purchases.iterator(),
            new HashSet<>(), new HashSet<>(), new HashSet<>())));
    }

    private void reconcile(PluginCall call, Iterator<Purchase> purchases, Set<String> owned,
                           Set<String> pending, Set<String> retry) {
        while (purchases.hasNext()) {
            Purchase p = purchases.next();
            if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) {
                pending.addAll(p.getProducts());
                continue;
            }
            if (p.getPurchaseState() != Purchase.PurchaseState.PURCHASED || p.isSuspended()) continue;
            if (p.isAcknowledged()) {
                owned.addAll(p.getProducts());
                continue;
            }
            AcknowledgePurchaseParams params = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(p.getPurchaseToken()).build();
            client.acknowledgePurchase(params, result -> main.post(() -> {
                if (current != call) return;
                if (result.getResponseCode() == OK) owned.addAll(p.getProducts());
                else retry.addAll(p.getProducts());
                reconcile(call, purchases, owned, pending, retry);
            }));
            return;
        }
        cache.edit().putStringSet("owned", owned).apply();
        finish(call, new JSObject().put("owned", new JSArray(owned))
            .put("pending", new JSArray(pending)).put("retry", new JSArray(retry)));
    }

    private void details(PluginCall call, Collection<String> products, Consumer<List<ProductDetails>> success) {
        List<QueryProductDetailsParams.Product> list = new ArrayList<>();
        for (String id : products) list.add(QueryProductDetailsParams.Product.newBuilder()
            .setProductId(id).setProductType(INAPP).build());
        client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(list).build(),
            (result, data) -> main.post(() -> {
                if (current != call) return;
                if (result.getResponseCode() != OK) fail(call, "UNAVAILABLE");
                else success.accept(data.getProductDetailsList());
            }));
    }

    private ProductDetails.OneTimePurchaseOfferDetails offer(ProductDetails product) {
        if (!ids.contains(product.getProductId()) || !INAPP.equals(product.getProductType())) return null;
        List<ProductDetails.OneTimePurchaseOfferDetails> options = product.getOneTimePurchaseOfferDetailsList();
        if (options == null || options.isEmpty()) {
            options = Collections.singletonList(product.getOneTimePurchaseOfferDetails());
        }
        for (ProductDetails.OneTimePurchaseOfferDetails option : options) {
            if (option != null && option.getRentalDetails() == null && option.getPreorderDetails() == null
                && option.getOfferId() == null) return option;
        }
        return null;
    }

    @PluginMethod
    public void prices(PluginCall call) {
        begin(call, () -> details(call, ids, products -> {
            JSObject prices = new JSObject();
            for (ProductDetails product : products) {
                ProductDetails.OneTimePurchaseOfferDetails option = offer(product);
                if (option != null) prices.put(product.getProductId(), option.getFormattedPrice());
            }
            finish(call, new JSObject().put("prices", prices));
        }));
    }

    @PluginMethod
    public void buy(PluginCall call) {
        String sku = call.getString("sku");
        if (!ids.contains(sku)) {
            call.reject("Unknown product");
            return;
        }
        begin(call, () -> query(call, purchases -> {
            // Recheck pending and owned products just before opening Google Play.
            for (Purchase p : purchases) {
                if (sku.equals(COLLECTION) || p.getProducts().contains(COLLECTION) || p.getProducts().contains(sku)) {
                    fail(call, "OVERLAP");
                    return;
                }
            }
            details(call, Collections.singletonList(sku), products -> {
                for (ProductDetails product : products) {
                    if (!sku.equals(product.getProductId())) continue;
                    ProductDetails.OneTimePurchaseOfferDetails option = offer(product);
                    if (option == null || !option.getFormattedPrice().equals(call.getString("price"))) break;
                    if (getActivity() == null || !getActivity().hasWindowFocus()) {
                        fail(call, "INACTIVE");
                        return;
                    }
                    BillingFlowParams.ProductDetailsParams.Builder item =
                        BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product);
                    String token = option.getOfferToken();
                    if (token != null && !token.isEmpty()) item.setOfferToken(token);
                    BillingFlowParams flow = BillingFlowParams.newBuilder()
                        .setProductDetailsParamsList(Collections.singletonList(item.build())).build();
                    int code = client.launchBillingFlow(getActivity(), flow).getResponseCode();
                    if (code == OK) finish(call, new JSObject());
                    else fail(call, code == ITEM_ALREADY_OWNED ? "OVERLAP" : "UNAVAILABLE");
                    return;
                }
                fail(call, "RECHECK_PRICE");
            });
        }));
    }

    @Override
    protected void handleOnDestroy() {
        main.removeCallbacksAndMessages(null);
        if (current != null) fail(current, "CLOSED");
        if (client != null) client.endConnection();
        client = null;
    }
}
