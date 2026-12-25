package com.jjaem.shw;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // 앱 전용 플러그인은 super.onCreate보다 먼저 등록해야 한다.
        registerPlugin(GalleryPlugin.class);
        Store.register(this);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
