'use strict'
;(()=>{
  const L=(zh,en,ja)=>({zh,en,ja})[lang]
  const panel=$('aiPanel'),data=globalThis.WhichBuildData,api=globalThis.WhichBuildAI
  const state={task:'subtitles',vramGB:8}
  let exampleBudget=true
  const labels=()=>({
    subtitles:L('音视频字幕','Subtitles','字幕生成'),ocr:L('图片识字','OCR','文字認識'),chat:L('本地对话','Local chat','ローカル対話'),
    cutout:L('图片抠图','Cutout','背景除去'),upscale:L('图片放大','Upscale','超解像'),
    cpu:'CPU',cuda:'NVIDIA CUDA',metal:'Apple Metal',vulkan:'Vulkan',
    windows:'Windows',macos:'macOS',linux:'Linux',gui:L('图形界面','Desktop GUI','デスクトップ'),cli:L('命令行','CLI','コマンド'),library:L('代码库','Library','ライブラリ'),
    srt:L('直接导出 SRT','SRT export','SRT 出力'),segments:L('需自行生成字幕','Segments only','区間データのみ'),png:'PNG',text:'TXT',image:L('图片','Image','画像'),
    published:L('公开实测','Published run','公開実測'),local:L('项目组实测','Project test','開発側の実測'),
    reference_only:L('仅供参考 · 系统未注明','Reference · OS unknown','参考 · OS 不明'),
    unverified:L('缺少匹配实测','No matching test','該当する実測なし'),over_budget:L('已有记录超预算','Runs above budget','実測値は予算超過')
  })
  function card(t){
    const l=labels()
    const rows=t.observations.length?t.observations:t.overBudgetRuns||t.referenceRuns||[]
    const r=rows[0]
    const stats=rows.map(o=>{
      const details=o.kind==='local'?[o.device,l[o.system],o.version,o.model,o.actual]:
        [o.device,o.runtime||(o.threads+' threads'),o.version,o.model,o.precision,(o.vramMB?'VRAM ':'RAM ')+(o.vramMB||o.ramMB)+' MB',o.seconds+' s']
      if(state.vramGB&&o.vramMB>state.vramGB*1000)details.push(l.over_budget)
      return esc(details.join(' · '))
    }).join('<hr>')
    const note=L('该配置的资源占用未知','Resource usage unknown','必要メモリは不明')
    return '<article><div class="aiRow"><h2>'+esc(t.name)+'</h2><strong class="'+t.evidence+'">'+l[t.evidence]+'</strong></div>'+
      '<small>'+[...t.interfaces.map(k=>l[k]),l[t.output],t.backends.map(k=>l[k]).join(' / ')].join(' · ')+'</small>'+
      '<p>'+esc(t.setup[WB.languages.indexOf(lang)])+'</p><div class="aiStats">'+(stats||note)+'</div>'+
      (t.estimatedVRAMGB?'<details><summary>'+L('官方显存估算','Project VRAM estimates','公式 VRAM 目安')+'</summary>'+Object.entries(t.estimatedVRAMGB).map(([k,v])=>k+' ≈ '+v+' GB').join(' · ')+'</details>':'')+
      '<div class="aiLinks"><a href="'+esc(t.source)+'" target="_blank" rel="noopener">GitHub ↗</a>'+
      (r?.kind==='published'?'<a target="_blank" rel="noopener" href="'+esc(r.source)+'">'+L('测试原文','Benchmark','測定元')+' ↗</a>':'')+
      (t.formatSource?'<a target="_blank" rel="noopener" href="'+esc(t.formatSource)+'">SRT ↗</a>':'')+
      (r?.kind==='local'?'<code>'+esc(r.command)+'</code>':'')+'</div></article>'
  }
  function results(){
    const zone=$('aiResults')
    let result
    try{result=api.query(state)}catch{
      zone.textContent=L('系统与计算方式不匹配，请调整筛选。','Check the system and backend combination.','OS と実行環境を確認してください。');return
    }
    zone.innerHTML='<div class="aiRow"><b>'+result.matches.length+L(' 个候选',' candidates',' 件')+'</b><button id="aiJSON">'+L('导出结果','Export','出力')+' JSON ↓</button></div>'+
      (result.matches.length?'<div class="aiCards">'+result.matches.map(card).join('')+'</div>':L('当前库里没有匹配项，试试清空筛选或取消“仅看有实测的方案”。','No records match. Try fewer filters.','該当なし。条件を減らしてください。'))
    $('aiJSON').onclick=()=>{
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}))
      link.download='whichbuild-results.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500)
    }
  }
  function page(){
    const l=labels()
    $('aiLink').innerHTML='<b>AI</b><span>'+L('8GB 显存能离线做字幕吗？','Offline subtitles with 8 GB VRAM?','VRAM 8GB でオフライン字幕生成？')+'</span><strong>'+L('查兼容性','Check tools','互換性')+' →</strong>'
    const active=location.hash==='#ai'
    panel.hidden=!active
    document.body.classList.toggle('aiOpen',active)
    if(!active)return
    const select=(key,title,list=api.inputSchema.properties[key].enum)=>
      '<label>'+title+'<select name="'+key+'">'+(key==='task'?'':'<option value="">'+L('不限','Any','指定なし')+'</option>')+
      list.map(k=>'<option value="'+k+'" '+(state[key]===k?'selected':'')+'>'+(l[k]||k+' GB')+'</option>').join('')+'</select></label>'
    panel.innerHTML='<div class="aiWrap"><div class="aiRow"><a href="#">← '+L('下载助手','Downloads','ダウンロード')+'</a><small>'+data.reviewed+' · '+data.tools.length+' '+L('个项目','projects','件')+'</small></div>'+
      '<h1>'+L('本地 AI 工具兼容性','Local AI compatibility','ローカル AI 互換性')+'</h1><p>'+
      L('模型备好后可离线使用，无需云端密钥。选择显存会限定独显方案。','Offline after setup, no cloud key needed. A VRAM budget selects dedicated GPU paths.','準備後はオフラインで利用可能。VRAM 指定時は専用 GPU のみ。')+'</p>'+
      '<div class="aiFilters">'+select('task',L('任务','Task','用途'))+select('system',L('系统','OS','OS'))+select('backend',L('计算方式','Backend','実行環境'))+
      select('vramGB',L('显存预算','VRAM','VRAM'),[2,3,4,6,8,10,12,16,24,32,48,80])+select('interface',L('使用方式','Interface','操作方法'))+'</div>'+
      '<div class="aiChecks">'+(state.task==='subtitles'?'<label><input name="output" type="checkbox" '+(state.output?'checked':'')+'> '+l.srt+'</label>':'')+
      '<label><input name="measuredOnly" type="checkbox" '+(state.measuredOnly?'checked':'')+'> '+L('仅看有实测的方案','Tested paths only','実測あり')+'</label><button id="aiReset">'+L('清空筛选','Clear filters','条件解除')+'</button></div>'+
      '<p class="aiNote">'+L('实测只代表所列配置。选定系统后，未注明系统的记录仅供参考。','With an OS selected, runs missing the OS are references only.','OS 選択時、OS 不明の実測は参考値です。')+
      (state.task==='subtitles'?L(' 字幕基准只测转录（音频 13 分钟，beam = 5），显存占用并非最低要求。',' Transcription only, 13 minutes of audio, beam 5. Usage is not a minimum.',' 文字起こしのみ、音声13分、beam 5。使用量は最低要件ではありません。'):'')+'</p>'+
      '<div id="aiResults" aria-live="polite"></div></div>'
    panel.querySelector('[name=vramGB]').disabled=['cpu','metal'].includes(state.backend)||state.system==='macos'
    $('aiReset').onclick=()=>{for(const k of Object.keys(state))if(k!=='task')delete state[k];page()}
    results()
  }
  panel.onchange=({target:x})=>{
    const k=x.name
    if(x.type==='checkbox'){if(x.checked)state[k]=k==='output'?'srt':true;else delete state[k]}
    else if(!x.value)delete state[k]
    else state[k]=k==='vramGB'?Number(x.value):x.value
    if(k==='vramGB')exampleBudget=false
    if(k==='task'){
      delete state.output
      if(exampleBudget)delete state.vramGB
      exampleBudget=false
    }
    if(['cpu','metal'].includes(state.backend)||state.system==='macos')delete state.vramGB
    if(k==='task'||k==='backend'||k==='system'){
      page()
      panel.querySelector('[name='+k+']').focus({preventScroll:true})
    }else results()
  }
  new MutationObserver(page).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
  window.addEventListener('hashchange',()=>{page();window.scrollTo(0,0)})
  page()
})()
