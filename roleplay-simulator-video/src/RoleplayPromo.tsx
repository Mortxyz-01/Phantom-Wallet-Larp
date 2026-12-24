import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill, Easing, Interactive, interpolate, Sequence, Track, useCurrentFrame, useVideoConfig} from 'remotion';

const palette = {
  bg: '#09090e', ink: '#f7f7fc', muted: '#a7a4b7', lilac: '#c2acff', line: '#282333',
};

const stage: CSSProperties = {
  backgroundColor: palette.bg,
  color: palette.ink,
  fontFamily: 'Arial, Helvetica, sans-serif',
  overflow: 'hidden',
};

const Scene = ({children}: {children: ReactNode}) => (
  <AbsoluteFill style={stage}>
    <div style={{position:'absolute', inset:0, background:'radial-gradient(ellipse at 50% 31%, rgba(114,75,212,.18), transparent 57%)'}} />
    <div style={{position:'absolute', top:220, left:92, right:92, borderTop:'1px solid #352d46'}} />
    {children}
    <div style={{position:'absolute', bottom:120, left:92, right:92, borderTop:'1px solid #352d46'}} />
  </AbsoluteFill>
);

const SimulationLabel = () => (
  <div style={{position:'absolute', top:112, left:92, right:92, display:'flex', justifyContent:'space-between', alignItems:'center', gap:24}}>
    <Interactive.Div name="Persistent simulation label" style={{fontSize:34, fontWeight:800, letterSpacing:2.4, color:'#d7c8ff', border:'2px solid #9a82d7', borderRadius:60, padding:'18px 27px', whiteSpace:'nowrap', backgroundColor:'#161221'}}>
      SIMULASI FIKTIF
    </Interactive.Div>
    <Interactive.Div name="No real funds notice" style={{fontSize:30, fontWeight:600, letterSpacing:1, color:'#c3bdd3', textAlign:'right'}}>
      TANPA UANG ASLI
    </Interactive.Div>
  </div>
);

const Orbit = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div style={{position:'absolute', left:125, top:330, width:830, height:830, display:'grid', placeItems:'center'}}>
      <div style={{position:'absolute', width:820, height:820, borderRadius:'50%', border:'2px solid #4e3d72', opacity:.7, scale:interpolate(frame,[0,4*fps],[.84,1.03],{extrapolateRight:'clamp',easing:Easing.out(Easing.cubic)})}} />
      <div style={{position:'absolute', width:680, height:680, borderRadius:'50%', border:'2px solid #8d74c9', rotate:interpolate(frame,[0,5*fps],['-18deg','22deg'],{extrapolateRight:'clamp'}), scale:'1 .62'}} />
      <div style={{position:'absolute', width:680, height:680, borderRadius:'50%', border:'2px solid #6d5799', rotate:interpolate(frame,[0,5*fps],['60deg','95deg'],{extrapolateRight:'clamp'}), scale:'1 .62'}} />
      <div style={{width:480,height:480,borderRadius:'50%',background:'radial-gradient(circle at 29% 22%, #e0d3ff 0%, #8368c6 22%, #332052 49%, #100d1d 76%)',boxShadow:'0 0 112px #52378b66, inset -45px -60px 110px #100b1b',scale:interpolate(frame,[0,1.4*fps],[.60,1],{extrapolateRight:'clamp',easing:Easing.out(Easing.cubic)})}} />
      <div style={{position:'absolute',width:786,height:786,rotate:interpolate(frame,[0,5*fps],['-70deg','55deg'],{extrapolateRight:'clamp'})}}>
        <div style={{position:'absolute',left:370,top:0,width:36,height:36,borderRadius:'50%',backgroundColor:'#d7c5ff',boxShadow:'0 0 28px #9b79ff'}} />
      </div>
    </div>
  );
};

const Opening = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <Scene>
      <Orbit />
      <div style={{position:'absolute',left:92,right:92,top:1170}}>
        <Interactive.Div name="Opening headline" style={{fontSize:132,fontWeight:800,lineHeight:0.96,letterSpacing:-8,color:'#f7f7fc',opacity:interpolate(frame,[.2*fps,1.1*fps],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'}),translate:interpolate(frame,[.2*fps,1.1*fps],['0px 60px','0px 0px'],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.out(Easing.cubic)})}}>
          BIG TRADER<br/>ENERGY.
        </Interactive.Div>
        <Interactive.Div name="Opening punchline" style={{marginTop:42,fontSize:48,fontWeight:500,lineHeight:1.15,color:'#c2acff',opacity:interpolate(frame,[.75*fps,1.5*fps],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'})}}>
          Di dunia sendiri.
        </Interactive.Div>
      </div>
    </Scene>
  );
};

const ChartIllustration = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div style={{position:'absolute',left:92,right:92,top:388,height:675,borderRadius:56,border:'2px solid #423653',background:'linear-gradient(145deg, #20182d, #0e0c15)',overflow:'hidden',boxShadow:'0 35px 100px #0007'}}>
      <Interactive.Div name="Chart illustration caption" style={{position:'absolute',left:46,top:48,fontSize:31,letterSpacing:3,fontWeight:700,color:'#c2acff'}}>ILUSTRASI MARKET</Interactive.Div>
      <svg width="100%" height="100%" viewBox="0 0 896 675" style={{position:'absolute',inset:0}}>
        <defs>
          <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a88af8" stopOpacity=".3"/>
            <stop offset="100%" stopColor="#a88af8" stopOpacity="0"/>
          </linearGradient>
        </defs>
        {[165,265,365,465,565].map(y=><line key={y} x1="46" x2="850" y1={y} y2={y} stroke="#3d344d" strokeWidth="1"/>)}
        {[46,180,314,448,582,716,850].map(x=><line key={x} x1={x} x2={x} y1="165" y2="565" stroke="#30283e" strokeWidth="1"/>)}
        <path d="M 46 490 C 118 487 142 390 200 411 S 285 452 345 345 S 424 270 487 330 S 575 403 626 275 S 718 190 764 234 S 814 230 850 179 L 850 565 L 46 565 Z" fill="url(#chart-fill)" opacity={interpolate(frame,[0,2.1*fps],[0,1],{extrapolateRight:'clamp'})}/>
        <path d="M 46 490 C 118 487 142 390 200 411 S 285 452 345 345 S 424 270 487 330 S 575 403 626 275 S 718 190 764 234 S 814 230 850 179" fill="none" stroke="#cbb7ff" strokeWidth="8" strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={interpolate(frame,[.15*fps,2.6*fps],[1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.out(Easing.cubic)})}/>
        <circle cx="850" cy="179" r="13" fill="#e6d9ff" opacity={interpolate(frame,[2.4*fps,2.8*fps],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'})}/>
      </svg>
      <Interactive.Div name="Illustration only notice" style={{position:'absolute',left:46,bottom:40,fontSize:31,fontWeight:500,color:'#b7afc5'}}>Bukan data transaksi.</Interactive.Div>
    </div>
  );
};

const Scenario = () => {
  const frame=useCurrentFrame();
  const {fps}=useVideoConfig();
  return (
    <Scene>
      <ChartIllustration />
      <div style={{position:'absolute',left:92,right:92,top:1170}}>
        <Interactive.Div name="Scenario headline" style={{fontSize:104,lineHeight:1.02,letterSpacing:-5.8,fontWeight:800,color:'#f7f7fc',translate:interpolate(frame,[0,.8*fps],['0px 48px','0px 0px'],{extrapolateRight:'clamp',easing:Easing.out(Easing.cubic)}),opacity:interpolate(frame,[0,.8*fps],[0,1],{extrapolateRight:'clamp'})}}>
          Mainkan<br/>skenariomu.
        </Interactive.Div>
        <Interactive.Div name="Scenario subtitle" style={{fontSize:48,lineHeight:1.25,fontWeight:500,marginTop:44,color:'#bcb4cd',opacity:interpolate(frame,[.6*fps,1.4*fps],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'})}}>
          Eksplorasi grafik dan keputusan secara fiktif.
        </Interactive.Div>
      </div>
    </Scene>
  );
};

const Closing = () => {
  const frame=useCurrentFrame();
  const {fps}=useVideoConfig();
  return (
    <Scene>
      <div style={{position:'absolute',top:335,left:92,right:92,height:350,display:'grid',placeItems:'center'}}>
        <div style={{width:270,height:270,borderRadius:70,rotate:interpolate(frame,[0,1.2*fps],['-22deg','0deg'],{extrapolateRight:'clamp',easing:Easing.out(Easing.cubic)}),scale:interpolate(frame,[0,1.2*fps],[.72,1],{extrapolateRight:'clamp',easing:Easing.out(Easing.cubic)}),background:'linear-gradient(140deg,#d2bfff,#8065cc 65%,#58468c)',boxShadow:'0 0 100px #8a68de55',display:'grid',placeItems:'center'}}>
          <span style={{color:'#181023',fontSize:143,fontWeight:800,letterSpacing:-12}}>R.</span>
        </div>
      </div>
      <div style={{position:'absolute',left:92,right:92,top:810,textAlign:'center'}}>
        <Interactive.Div name="Closing headline" style={{fontSize:136,lineHeight:.96,fontWeight:800,color:'#f7f7fc',letterSpacing:-8,opacity:interpolate(frame,[.2*fps,1.0*fps],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'}),translate:interpolate(frame,[.2*fps,1.0*fps],['0px 55px','0px 0px'],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.out(Easing.cubic)})}}>
          ROLEPLAY<br/>LAB.
        </Interactive.Div>
        <Interactive.Div name="Closing tagline" style={{marginTop:64,fontSize:52,color:'#c2acff',lineHeight:1.2,fontWeight:600,opacity:interpolate(frame,[.9*fps,1.8*fps],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'})}}>
          Real imagination.<br/>Zero real money.
        </Interactive.Div>
        <Interactive.Div name="Playful sign-off" style={{marginTop:68,fontSize:42,color:'#b8b1c6',fontWeight:500,opacity:interpolate(frame,[1.7*fps,2.4*fps],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'})}}>Buat seru-seruan aja.</Interactive.Div>
      </div>
    </Scene>
  );
};

export const RoleplayPromo = () => {
  const {fps}=useVideoConfig();
  return (
    <AbsoluteFill style={stage}>
      <Track name="Scenes">
        <Sequence name="Opening - Big trader energy" from={0} durationInFrames={5*fps}><Opening/></Sequence>
        <Sequence name="Fictional market scenario" from={5*fps} durationInFrames={8*fps}><Scenario/></Sequence>
        <Sequence name="Closing - Roleplay Lab" from={13*fps} durationInFrames={7*fps}><Closing/></Sequence>
      </Track>
      <SimulationLabel />
    </AbsoluteFill>
  );
};
