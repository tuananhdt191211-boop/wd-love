import { HtmlLang } from "@/components/site/HtmlLang";

/** Bản tiếng Anh của website (src/lib/site-lang.ts): cùng component với bản tiếng Việt, nhận lang="en" */
export default function EnglishLayout({ children }: LayoutProps<"/en">) {
  return (
    <>
      <HtmlLang lang="en" />
      {children}
    </>
  );
}
