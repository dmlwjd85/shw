// 테스트가 public/voice 폴더를 읽을 수 있게 필요한 부분만 적어 둔 타입 선언
declare module "node:fs" {
  export function existsSync(path: string): boolean;
  export function readdirSync(path: string): string[];
  export function readFileSync(path: string, encoding: "utf8"): string;
  export function statSync(path: string): { size: number };
}
