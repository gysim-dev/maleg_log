import { mkdir, readFile, writeFile } from 'node:fs/promises';

const routes = {
  members: ['멤버', '하이코우멜러그(Hikomaleg) 멤버 뮤미·에나·논의 프로필과 SNS 링크를 확인하세요.'],
  fancams: ['직캠', '하이코우멜러그(Hikomaleg) 멤버별 직캠과 공연 풀캠을 모아 보는 영상 아카이브입니다.'],
  songs: ['발매곡', '하이코우멜러그(Hikomaleg)의 곡 목록, 공연 영상, 가사와 콜·믹스표를 확인하세요.'],
  schedule: ['공연 일정', '하이코우멜러그(Hikomaleg)의 예정·지난 공연 날짜, 장소, 출연 시간과 세트리스트를 확인하세요.'],
  history: ['히스토리', '하이코우멜러그(Hikomaleg)의 데뷔부터 주요 활동을 기록한 타임라인입니다.']
};

const original = await readFile('dist/index.html', 'utf8');
function replaceOnce(html, pattern, replacement) {
  const next = html.replace(pattern, replacement);
  if (next === html) throw new Error('Missing or unchanged page template field: ' + pattern);
  return next;
}

let template = replaceOnce(original, '<head>', '<head>\n<base href="/">');
template = replaceOnce(template, /href="#(members|fancams|songs|schedule|history)?"/g, (_, route) => 'href="/' + (route ? route + '/' : '') + '"');
template = replaceOnce(template, "const route = location.hash.slice(1);", "const route = location.hash.slice(1) || location.pathname.split('/').filter(Boolean)[0];");
template = replaceOnce(template, /(<\/head>)/, `<script>
const legacyMenu = location.hash.slice(1);
if (location.pathname === '/' && ${JSON.stringify(Object.keys(routes))}.includes(legacyMenu)) {
  location.replace('/' + legacyMenu + '/' + location.search);
}
</script>
$1`);

for (const [route, [label, description]] of Object.entries(routes)) {
  const title = '하이코우멜러그 ' + label + ' | 멜러그 로그';
  const url = 'https://hikomaleg.cloud/' + route + '/';
  const panel = new RegExp('(<section\\b[^>]*\\bdata-panel="' + route + '"[^>]*?) hidden(?=[\\s>])');
  let page = replaceOnce(template, panel, '$1');
  page = replaceOnce(page, '<div id="home">', '<div id="home" hidden>');
  page = replaceOnce(page, /<title>[^<]+<\/title>/, '<title>' + title + '</title>');
  page = replaceOnce(page, /((?:name="twitter:title"|property="og:title") content=")[^"]+/g, '$1' + title);
  page = replaceOnce(page, /((?:name="(?:twitter:)?description"|property="og:description") content=")[^"]+/g, '$1' + description);
  page = replaceOnce(page, /((?:rel="canonical" href|property="og:url" content)=")[^"]+/g, '$1' + url);
  page = replaceOnce(page, /document\.title = (?:title|heading) \? [^;]+;/g, 'document.title = ' + JSON.stringify(title) + ';');
  if (route === 'schedule') {
    page = page.replace(/(<section class="upcoming schedule-month" aria-labelledby="schedule-\d{4}-\d{2}") hidden>/g, '$1>');
  }
  await mkdir('dist/' + route, { recursive: true });
  await writeFile('dist/' + route + '/index.html', page);
}

await writeFile('dist/index.html', template);
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const menuUrls = Object.keys(routes).map(route => '  <url><loc>https://hikomaleg.cloud/' + route + '/</loc></url>').join('\n');
await writeFile('dist/sitemap.xml', replaceOnce(sitemap, '</urlset>', menuUrls + '\n</urlset>'));
