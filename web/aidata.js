'use strict'
;(()=>{
  const base='https://github.com/'
  const benchmark=base+'SYSTRAN/faster-whisper#benchmark'
  const gpu=(version,precision,vramMB,seconds)=>({
    kind:'published',backend:'cuda',device:'RTX 3070 Ti 8 GB',runtime:'CUDA 12.4',
    version,model:'large-v2',precision,beam:5,audioMinutes:13,vramMB,seconds,source:benchmark
  })
  const cpu=(version,precision,ramMB,seconds)=>({
    kind:'published',backend:'cpu',device:'i7-12700K',threads:8,
    version,model:'small',precision,beam:5,audioMinutes:13,ramMB,seconds,source:benchmark
  })
  const desktop=['windows','macos','linux']
  function entry(repo,name,task,interfaces,systems,backends,output,setup,observations=[],extra={}){
    return {repo,name,task,interfaces,systems,backends,output,setup,observations,
      source:base+repo,offlineAfterSetup:true,requiresCloudKey:false,...extra}
  }
  const db={schemaVersion:1,reviewed:'2026-12-14',tools:[
    entry('ggml-org/whisper.cpp','whisper.cpp','subtitles',['cli','library'],desktop,['cpu','cuda','metal'],'srt',
      ['下载模型，音频转为 16 位 WAV。用 -osrt 导出字幕。','Download weights, convert audio to 16-bit WAV and export with -osrt.','モデルと16ビット WAV を用意し、-osrt で字幕を出力。'],
      [gpu('1.7.2','FP16 + Flash Attention',4127,65),cpu('1.7.2','FP32',1049,125)],
      {formatSource:base+'ggml-org/whisper.cpp/blob/master/examples/cli/README.md'}),
    entry('openai/whisper','Whisper','subtitles',['cli','library'],desktop,['cpu','cuda'],'srt',
      ['先装 FFmpeg，备好模型。用 --output_format srt 导出。','Install FFmpeg and cache weights. Export with --output_format srt.','FFmpeg とモデルを用意し、--output_format srt で出力。'],
      [gpu('20240930','FP16',4708,143),cpu('20240930','FP32',2335,418)],
      {formatSource:base+'openai/whisper/blob/main/whisper/transcribe.py',estimatedVRAMGB:{tiny:1,base:1,small:2,medium:5,large:10,turbo:6}}),
    entry('SYSTRAN/faster-whisper','faster-whisper','subtitles',['library'],desktop,['cpu','cuda'],'segments',
      ['需写 Python 将时间戳转成字幕。离线时指定本地模型目录。','Write segments to SRT in Python. Load weights from a local directory.','ローカルモデルを指定し、Python で区間を字幕に変換。'],
      [gpu('1.1.0','INT8',2926,59),gpu('1.1.0','FP16',4525,63),cpu('1.1.0','INT8',1477,102)]),
    entry('chidiwilliams/buzz','Buzz','subtitles',['gui'],desktop,['cpu','cuda'],'srt',
      ['选本地模型，可直接导出 SRT / VTT。新版 Mac 需 Apple 芯片。','Select a local model and export SRT / VTT. Recent Mac builds require Apple silicon.','ローカルモデルで SRT / VTT 出力。最新 Mac 版は Apple シリコンが必要。']),
    entry('tesseract-ocr/tesseract','Tesseract','ocr',['cli','library'],desktop,['cpu'],'text',
      ['安装所需语言包。这里只验证了单行英文。','Install language packs. Only one English line was tested here.','言語データが必要。英語1行のみ確認済み。'],
      [{kind:'local',backend:'cpu',device:'AMD EPYC 9V74',system:'linux',version:'5.5.0',model:'eng',source:'data/ocr.png',command:'tesseract data/ocr.png stdout -l eng --psm 7',expected:'WhichBuild 2026',actual:'WhichBuild 2026'}]),
    entry('danielgatis/rembg','rembg','cutout',['cli','library'],desktop,['cpu','cuda'],'png',
      ['安装 CLI 组件，首次使用需下载模型。','Install CLI extras and cache the model before going offline.','CLI とモデルを先にインストール。']),
    entry('xinntao/Real-ESRGAN','Real-ESRGAN','upscale',['cli'],desktop,['vulkan'],'image',
      ['选择含模型的 NCNN 便携包，需要支持 Vulkan 的显卡。','Choose the NCNN package with models and a Vulkan GPU.','モデル同梱の NCNN 版と Vulkan 対応 GPU が必要。']),
    entry('ggml-org/llama.cpp','llama.cpp','chat',['cli','library'],desktop,['cpu','cuda','metal','vulkan'],'text',
      ['另备 GGUF 模型。内存占用受量化和上下文长度影响。','Supply a GGUF model. Memory depends on quantization and context length.','GGUF が必要。メモリ使用量は量子化と文脈長で変化。'])
  ]}
  if(typeof module!=='undefined')module.exports=db
  else globalThis.WhichBuildData=db
})()
