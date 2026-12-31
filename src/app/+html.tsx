import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

const FONT = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

const CSS = `
html{background:#E9ECEF}
body,body *{font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}
[dir="auto"]{word-break:keep-all;overflow-wrap:anywhere}
[role="heading"]{text-wrap:balance}
:focus-visible{outline:2px solid #3F4FDB;outline-offset:3px;border-radius:3px}
textarea,input{outline-offset:0!important}
h1:focus-visible{outline:none}
`;

/** 웹 전용 바깥 틀. 언어 · 글꼴 · 한국어 줄바꿈 · 초점 표시 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ko">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="description" content="고장 난 곳을 고르면 수리 기사에게 보낼 글을 만들고, 받은 견적을 같은 기준으로 비교합니다." />
        <meta name="theme-color" content="#F6F7F8" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        <link rel="stylesheet" href={FONT} />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
