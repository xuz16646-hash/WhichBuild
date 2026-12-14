/* WhichBuild. Filename inference only. Never execute a package to inspect it. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.WhichBuild = factory()
})(globalThis, function () {
  'use strict'
  const platforms = { windows: 'Windows', macos: 'macOS', linux: 'Linux', android: 'Android', ios: 'iOS', unknown: '?' }
  const chips = { x64: 'x64', arm64: 'ARM64', x86: 'x86', armv7: 'ARMv7', universal: 'Universal', unknown: '?' }
  const available = {
    windows: ['unknown','x64','arm64','x86'], macos: ['unknown','arm64','x64'],
    linux: ['unknown','x64','arm64','x86','armv7'],
    android: ['unknown','arm64','armv7','x64','x86'], ios: ['unknown'], unknown: ['unknown']
  }
  const languages = ['zh','en','ja']
  const names = {
    installer:['安装版','Installer','インストーラー'], portable:['便携版','Portable','ポータブル'],
    archive:['压缩包','Archive','アーカイブ'], disk:['磁盘映像','Disk image','ディスクイメージ'],
    program:['可执行文件','Executable','実行ファイル'], cli:['命令行','Command line','コマンドライン'],
    linuxPkg:['发行版软件包','Distro package','ディストリビューション用'],
    review:['需确认','Review','要確認'], mobile:['安卓安装包','Android package','Android アプリ'],
    unknown:['未标明','Unspecified','不明'], universal:['通用','Universal','ユニバーサル']
  }
  function label(key, lang='en') {
    return names[key]?.[languages.indexOf(lang)] || platforms[key] || chips[key] || key
  }
  function tokens(s, pattern) { return new RegExp('(?:^|[^a-z0-9])(?:'+pattern+')(?:[^a-z0-9]|$)').test(s) }
  function getArch(s) {
    // Composite names such as x86_64 must be consumed before checking for x86.
    const arms = /(?:^|[^a-z0-9])(?:arm[-_]?64(?:[-_]?v8a?)?|aarch64|armv8a?|apple[-_ ]?silicon|macarm64|winarm64|windowsarm64|linuxarm64|macosarm64|darwinarm64)(?=$|[^a-z0-9])/
    const found = []
    if (arms.test(s)) found.push('arm64')
    if (tokens(s,'x86[-_]64|x86_64h|x64|amd64|x86[-_]64bit|intel64|win64|intel|x64bit|winx64|linux64|mac64|osx64|winamd64|windowsx64|windowsamd64|linuxx64|linuxamd64|macosx64|darwinx64')) found.push('x64')
    if (tokens(s,'armv7[a-z]?|arm32(?:v7)?|armhf|armeabi[-_]v7a')) found.push('armv7')
    if (tokens(s.replace(/x86[-_]64/g,'x64'),'i[3-6]86|x86|ia32|winx86|32bit|32[-_]bit')) found.push('x86')
    if (tokens(s,'universal2?|noarch|allcpu|anycpu|fatbinary')) found.push('universal')
    if (tokens(s,'riscv\\w*|powerpc\\w*|ppc\\w*|s390x|mips\\w*|loongarch\\w*|armv6\\w*|armel|sparc\\w*')) return 'other'
    return found.length > 1 ? 'other' : found[0] || 'unknown'
  }
  function inspect(name, repo='') {
    const project=repo.toLowerCase()
    const s = name.toLowerCase()
    // Godot distributes the Windows application itself in a .exe.zip.
    const godot=project==='godotengine/godot' && /^godot_v[0-9.]+-stable_win(?:32|64|arm64)\.exe\.zip$/.test(s)
    const ignored = { name, os:'unknown', arch:'unknown', kind:'review', format:'', eligible:false, hidden:true, weight:0 }
    if (/(?:\.(?:asc|sig|sigstore|blockmap|pem|p7s|cer|sha\d*(?:sum)?|sha3-\d+|md5|txt|json|ya?ml|xml|zsync|torrent|map|spdx|log|pdb|nupkg|delta|patch|symbols|dSYM|zip\.sig|apk\.idsig|aab|jar|dll|so|dylib|wasm|whl|vsix|crx|xpi|pdf|png|jpe?g|svg)|\.tar\.(?:asc|sig))$/i.test(s)
      || tokens(s,'sha(?:1|256|384|512)sums?|checksums?|md5sums?|sbom|sources?|src|debug(?:symbols)?|symbols?|dsym|pdb|debuginfo|debugsymbols|dbgsym|devel|headers|source[-_]code|documentation|docs|sdk|patch|delta|update|updater|updaters|changelog|test|tests|testbuild|langpack|translations?|portableapps|appimage\\.zsync')
      || (!godot && /\.(?:msi|nsis|app|appimage|exe)\.(?:tar\.gz|zip)$/.test(s))) return ignored
    const format = s.match(/\.(tar\.(?:xz|gz|bz2|zst)|appimage|exe|msi|msixbundle|msix|appx|dmg|pkg|apk|ipa|deb|rpm|flatpak|snap|zip|7z|tgz|gz|xz|rar|bin|run)$/)?.[1] || ''
    const has = p => tokens(s,p)
    const targets = [
      ['android',format==='apk' || has('android|apk')],
      ['ios',format==='ipa' || has('ios|iphoneos|ipados')],
      ['windows',(project==='sharex/sharex' && /^sharex-[0-9.]+-portable-(x64|arm64)\.zip$/.test(s)) || ['exe','msi','msix','msixbundle','appx'].includes(format) || has('win(?:32|64|amd64|x64|arm64|x86)?|windows(?:32|64|x64|amd64|arm64)?|mingw(?:32|64)?|msvc|pc-windows|winnt')],
      ['macos',format==='dmg' || has('mac(?:osx?|64|arm64|osx64|osarm64)?|darwin(?:x64|arm64)?|osx(?:64)?|apple-darwin|mac[-_]os[-_]x|mac[-_]os|macintosh')],
      ['linux',['deb','rpm','appimage','flatpak','snap'].includes(format) || has('linux(?:32|64|x64|amd64|arm64)?|ubuntu|debian|fedora|archlinux|alpine|centos|appimage')]
    ].filter(([,ok])=>ok)
    const os = targets.length===1 ? targets[0][0] : 'unknown'
    let arch = getArch(s)
    // Project exceptions must be scoped and documented in docs/rules.md.
    if(project==='obsidianmd/obsidian-releases' && /^obsidian-1\.15\.1\.(exe|dmg)$/.test(s)) arch='universal'
    if(project==='git-for-windows/git' && /^git-[\d.]+-64-bit\.exe$/.test(s)) arch='x64'
    if(godot&&s.includes('win32')) arch='x86'
    if(project==='obsproject/obs-studio' && /^obs-studio-[0-9.]+-macos-apple\.dmg$/.test(s)) arch='arm64'
    const conflict = arch==='other' || targets.length > 1 || has('freebsd|openbsd|netbsd|solaris|sunos|webassembly|haiku')
    if (arch==='other') arch='unknown'
    const cli = has('cli|headless|console|server|cmd|daemon|command[-_]line') || /cli[-_.]\d/i.test(s)
    const auxiliary=/uninstall|unins[0-9]|crashpad|crashreport|setuphelper|installhelper/.test(s) ||
      has('helper|removal|cleanup|uninstallers?|unins|uninstall|uninstalltool|repair|runtime|libduckdb|libmpv')
    const variant=project==='lite-xl/lite-xl'?s.replace(/^lite-xl-/, ''):s
    const restricted = auxiliary || tokens(variant,'mingit|busybox|symbols|wasm|unsigned|unverified|experimental|nightly|canary|insiders?|beta\\d*|alpha\\d*|rc\\d*|preview|cuda\\d*|rocm|vulkan|avx\\w*|sse\\w*|x86[-_]64[-_]v[234]|musl|glibc\\d+|gpu|no[-_]sandbox|steamdeck|android[-_]tv|tv|wear|fdroid[-_]debug|legacy|lite|plugin|addons?|extensions?|plugins?|driver|libs?|runtime|tools?|bootstrapper|ffmpeg[-_]lib|webview|offline[-_]update') || /unsigned/.test(s) || /^mingit-/.test(s)
    let kind='review', weight=0
    if (format==='dmg') { kind='disk'; weight=96 }
    else if (format==='apk') { kind='mobile'; weight=90 }
    else if (format==='appimage') { kind='portable'; weight=96 }
    else if (['deb','rpm','flatpak','snap'].includes(format)) { kind='linuxPkg'; weight=62 }
    else if (['msi','pkg','msix','msixbundle','appx'].includes(format)) { kind='installer'; weight=92 }
    else if (format==='exe') {
      const setup = /setup|install(?:er)?/.test(s) || project==='git-for-windows/git' && /^git-[\d.]+-(64-bit|32-bit|arm64)\.exe$/.test(s) || project==='localsend/localsend' && /^localsend-\d[\d.]+-windows-x86-64\.exe$/.test(s)
      if (setup) { kind='installer'; weight=/usersetup/.test(s)?102:99 }
      else { kind='program'; weight=93 }
    } else if (['zip','7z','tgz','tar.gz','tar.xz','tar.bz2','tar.zst','rar'].includes(format)) { kind='archive'; weight=68 }
    if (weight && (godot || /portable/.test(s) || project==='localsend/localsend' && /^localsend-\d[\d.]+-windows-.+\.zip$/.test(s))) { kind='portable'; weight=81 }
    if (cli) kind='cli'
    const eligible = !!weight && !conflict && !restricted && !cli && os!=='unknown' && os!=='ios'
    return { name,os,arch,format,kind,eligible,weight,hidden:false }
  }
  function rank(assets, device, repo='') {
    const list = assets.map(a => {
      const info = inspect(a.name,repo)
      let state = 'review', score = 0
      if (info.hidden) state='extra'
      else if (info.os !== 'unknown' && device.os !== 'unknown' && info.os!==device.os) state='other'
      else if (info.arch!=='unknown' && info.arch!=='universal' && device.arch!=='unknown' && info.arch!==device.arch) state='other'
      else if (info.eligible && info.os===device.os) {
        const certain = info.arch==='universal' || (device.arch!=='unknown' && device.arch===info.arch)
        const distro = (info.kind==='linuxPkg' || info.os==='linux' && /(?:ubuntu|alpine|debian|fedora|centos|archlinux)/i.test(a.name))
        if(certain && !distro) { state='match'; score=info.weight+(info.arch==='universal'?0:4) }
        else { state='possible'; score=info.weight/3 }
      }
      return {...info, asset:a, state, score}
    }).sort((a,b)=>b.score-a.score)
    // Do not silently decide between editions with the same score.
    const top = list[0]
    const tied = top?.state==='match' && list[1]?.score===top.score
    return {list, best: top?.state==='match' && !tied ? top : null, tied}
  }
  function platform(nav) {
    const ua=nav.userAgent || ''
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints>1)) return 'ios'
    if (/Android/i.test(ua)) return 'android'
    if (/Windows/i.test(ua)) return 'windows'
    if (/Macintosh|Mac OS X/.test(ua)) return 'macos'
    if (/Linux/.test(ua) && !/CrOS/.test(ua)) return 'linux'
    return 'unknown'
  }
  async function detect(nav) {
    const os = platform(nav)
    let arch='unknown'
    try {
      const hints=await nav.userAgentData?.getHighEntropyValues(['architecture','bitness','wow64'])
      if (hints?.architecture==='arm' && hints.bitness==='64') arch='arm64'
      if (hints?.architecture==='x86' && (hints.bitness==='64'||hints.wow64)) arch='x64'
      if (hints?.architecture==='x86' && hints.bitness==='32' && !hints.wow64) arch='x86'
    } catch { /* User can pick the chip manually. */ }
    // Frozen user agents can misidentify Apple Silicon, Windows ARM and Android CPUs.
    if (os==='linux' && arch==='unknown' && !/Chrome|Chromium/.test(nav.userAgent)) arch=getArch(nav.userAgent.toLowerCase())
    return {os,arch:available[os].includes(arch)?arch:'unknown'}
  }
  function sizeChange(a,b){
    if(!a || !b || a.os!==b.os || a.format!==b.format || a.kind!==b.kind || a.arch!==b.arch ||
       !Number.isFinite(a.asset.size) || !Number.isFinite(b.asset.size))return null
    return b.asset.size-a.asset.size
  }
  return {sizeChange,platforms,chips,available,languages,label,inspect,rank,detect,platform}
})
