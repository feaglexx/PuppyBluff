import type { Metadata } from "next";
export const metadata: Metadata = {title: "汪汪酒馆", description: "2–4 人手机吹牛牌，开房后让朋友扫码入座。"};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
