# Build trailer audio from timeline.json and encode final mp4.
import json, subprocess
T=json.load(open('out/timeline.json')); S={s['name']:s for s in T['segs']}; DUR=T['frames']/30
cues=[] # (file, start, src_offset, length, vol, fade_in, fade_out)
cues.append(('audio/gong_low.wav',0.15,0,7,0.55,0,2))
cues.append(('audio/hub.wav',0.0,2,S['road']['t0']+0.5,3.0,2.0,0.8))
cues.append(('audio/combat.wav',S['road']['t0'],1,S['c4']['t0']-S['road']['t0']+0.4,2.0,0.15,0.6))
cues.append(('audio/hub.wav',S['c4']['t0'],30,S['scare']['t0']-S['c4']['t0'],1.2,0.8,0.1))
cues.append(('audio/sting.wav',S['scare']['t0']+10/30-0.05,0,2.6,0.8,0,0.5))
cues.append(('audio/gong.wav',S['c5']['t0'],0,5,0.5,0,1.5))
cues.append(('audio/boss_clean.wav',S['yin']['t0'],0,S['end']['t0']-S['yin']['t0']+2.5,1.4,0.3,2.5))
cues.append(('audio/gong.wav',S['boss6']['t0']-0.02,0,4,0.35,0,1.5))
cues.append(('audio/gong_low.wav',S['end']['t0']+0.05,0,DUR-S['end']['t0'],0.6,0,2.0))
inp=[]; fl=[]
for i,(f,st,off,ln,vol,fi,fo) in enumerate(cues):
    inp+=['-i',f]; ln=max(0.1,ln)
    c=f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,atrim={off}:{off+ln},asetpts=PTS-STARTPTS,volume={vol}'
    if fi: c+=f',afade=t=in:st=0:d={fi}'
    if fo: c+=f',afade=t=out:st={max(0,ln-fo)}:d={fo}'
    c+=f',adelay={int(st*1000)}|{int(st*1000)}[a{i}]'; fl.append(c)
fl.append(''.join(f'[a{i}]' for i in range(len(cues)))+f'amix=inputs={len(cues)}:normalize=0,atrim=0:{DUR},alimiter=limit=0.89[aout]')
subprocess.run(['ffmpeg','-y',*inp,'-filter_complex',';'.join(fl),'-map','[aout]','-c:a','pcm_s16le','out/mix.wav'],check=True,capture_output=True)
subprocess.run(['ffmpeg','-y','-framerate','30','-i','out/frames/%05d.jpg','-i','out/mix.wav','-c:v','libx264','-preset','slow','-crf','17','-pix_fmt','yuv420p','-profile:v','high','-movflags','+faststart',
 '-c:a','aac','-b:a','320k','-shortest','out/seventh-funeral-trailer.mp4'],check=True,capture_output=True)
print('ok', DUR)
