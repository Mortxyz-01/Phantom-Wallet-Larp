using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
using System.Runtime.InteropServices;

public static class OfflinePreview
{
    const int W = 720, H = 1280, FPS = 24;
    const float S = 2f / 3f;
    static Color Ink = Color.FromArgb(247,247,252), Lilac = Color.FromArgb(194,172,255), Muted = Color.FromArgb(183,176,200);
    static Color C(int r, int g, int b) {return Color.FromArgb(r,g,b);}
    static Color A(Color c, float opacity) {return Color.FromArgb((int)(Math.Max(0,Math.Min(1,opacity))*255+.5f),c);}
    static float Ease(float x) {x=Math.Max(0,Math.Min(1,x));return 1-(1-x)*(1-x)*(1-x);}
    static float Fade(float t,float a,float b) {return Ease((t-a)/(b-a));}

    static GraphicsPath Rounded(RectangleF r,float rad) {
        var p=new GraphicsPath();float d=rad*2;
        p.AddArc(r.X,r.Y,d,d,180,90);p.AddArc(r.Right-d,r.Y,d,d,270,90);
        p.AddArc(r.Right-d,r.Bottom-d,d,d,0,90);p.AddArc(r.X,r.Bottom-d,d,d,90,90);p.CloseFigure();return p;
    }
    static void FillRound(Graphics g,RectangleF r,float rad,Color col) {using(var p=Rounded(r,rad))using(var b=new SolidBrush(col))g.FillPath(b,p);}
    static void StrokeRound(Graphics g,RectangleF r,float rad,Color col,float width) {using(var p=Rounded(r,rad))using(var pen=new Pen(col,width))g.DrawPath(pen,p);}
    static void Text(Graphics g,string s,float x,float y,float size,Color color,bool bold=false,StringAlignment align=StringAlignment.Near,float width=896) {
        using(var f=new Font("Segoe UI",size,bold?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel))
        using(var b=new SolidBrush(color))using(var fmt=(StringFormat)StringFormat.GenericTypographic.Clone()) {
            fmt.Alignment=align;fmt.LineAlignment=StringAlignment.Near;fmt.FormatFlags|=StringFormatFlags.NoWrap;
            g.DrawString(s,f,b,new RectangleF(x,y,width,size*1.5f),fmt);
        }
    }
    static void Line(Graphics g,float x1,float y1,float x2,float y2,Color c,float w=1) {using(var p=new Pen(c,w))g.DrawLine(p,x1,y1,x2,y2);}
    static void Glow(Graphics g,RectangleF rect,Color center,Color rim,PointF origin) {
        using(var path=new GraphicsPath()){path.AddEllipse(rect);using(var brush=new PathGradientBrush(path)){brush.CenterPoint=origin;brush.CenterColor=center;brush.SurroundColors=new Color[]{rim};g.FillPath(brush,path);}}
    }
    static void Base(Graphics g) {
        g.Clear(C(9,9,14));
        Glow(g,new RectangleF(-100,100,1280,1180),C(34,26,57),C(9,9,14),new PointF(540,530));
        Line(g,92,220,988,220,C(53,45,70));Line(g,92,1800,988,1800,C(53,45,70));
    }
    static void Label(Graphics g) {
        FillRound(g,new RectangleF(92,112,365,70),35,C(22,18,33));
        StrokeRound(g,new RectangleF(92,112,365,70),35,C(151,131,212),2);
        Text(g,"SIMULASI FIKTIF",92,128,31,C(218,206,255),true,StringAlignment.Center,365);
        Text(g,"TANPA UANG ASLI",485,134,28,C(194,187,211),true,StringAlignment.Far,503);
    }
    static void Orbit(Graphics g,float t) {
        const float cx=540,cy=745;
        float scale=.84f+.19f*Fade(t,0,4);
        using(var p=new Pen(C(72,58,108),2))g.DrawEllipse(p,cx-410*scale,cy-410*scale,820*scale,820*scale);
        for(int i=0;i<2;i++) {var st=g.Save();g.TranslateTransform(cx,cy);g.RotateTransform((i==0?-18:60)+t*(i==0?8:7));using(var p=new Pen(i==0?C(141,116,201):C(109,87,153),2))g.DrawEllipse(p,-340,-210,680,420);g.Restore(st);}
        float r=240*(.6f+.4f*Fade(t,0,1.4f));
        Glow(g,new RectangleF(cx-r-90,cy-r-90,2*r+180,2*r+180),C(79,54,132),Color.FromArgb(0,20,14,32),new PointF(cx,cy));
        Glow(g,new RectangleF(cx-r,cy-r,2*r,2*r),C(226,214,255),C(16,12,28),new PointF(cx-r*.40f,cy-r*.50f));
        using(var p=new Pen(C(120,93,182),1.5f))g.DrawEllipse(p,cx-r,cy-r,2*r,2*r);
        double theta=(-160+t*25)*Math.PI/180;
        float ox=cx+392*(float)Math.Cos(theta),oy=cy+392*(float)Math.Sin(theta);
        Glow(g,new RectangleF(ox-37,oy-37,74,74),C(191,164,255),Color.FromArgb(0,100,70,180),new PointF(ox,oy));
        using(var br=new SolidBrush(C(222,209,255)))g.FillEllipse(br,ox-15,oy-15,30,30);
    }
    static void Opening(Graphics g,float t) {
        Orbit(g,t);float a=Fade(t,.2f,1.1f),dy=55*(1-a);
        Text(g,"BIG TRADER",92,1168+dy,120,A(Ink,a),true);
        Text(g,"ENERGY.",92,1290+dy,120,A(Ink,a),true);
        Text(g,"Di dunia sendiri.",92,1478,47,A(Lilac,Fade(t,.75f,1.5f)));
    }
    static void Chart(Graphics g,float t) {
        RectangleF rect=new RectangleF(92,388,896,675);
        using(var p=Rounded(rect,56))using(var br=new LinearGradientBrush(rect,C(31,23,44),C(14,12,21),40f))g.FillPath(br,p);
        StrokeRound(g,rect,56,C(66,54,83),2);
        Text(g,"ILUSTRASI MARKET",138,436,31,Lilac,true);
        for(int y=553;y<=953;y+=100)Line(g,138,y,942,y,C(56,48,72),1.5f);
        for(int x=138;x<=942;x+=134)Line(g,x,553,x,953,C(48,40,62),1);
        var pts=new PointF[]{new PointF(138,878),new PointF(210,863),new PointF(292,799),new PointF(370,835),new PointF(437,733),new PointF(500,671),new PointF(579,718),new PointF(658,752),new PointF(718,663),new PointF(800,590),new PointF(868,622),new PointF(942,567)};
        var st=g.Save();float vis=Fade(t,.15f,2.6f);g.SetClip(new RectangleF(138,530,804*vis+1,430));
        using(var p=new GraphicsPath()){p.AddCurve(pts,0.4f);p.AddLine(942,567,942,953);p.AddLine(942,953,138,953);p.CloseFigure();using(var br=new LinearGradientBrush(new RectangleF(138,560,804,400),Color.FromArgb(77,168,138,248),Color.FromArgb(0,168,138,248),90))g.FillPath(br,p);}
        using(var pen=new Pen(C(203,183,255),8)){pen.StartCap=LineCap.Round;pen.EndCap=LineCap.Round;g.DrawCurve(pen,pts,.4f);}g.Restore(st);
        using(var br=new SolidBrush(A(C(230,217,255),Fade(t,2.4f,2.8f))))g.FillEllipse(br,930,555,24,24);
        Text(g,"Bukan data transaksi.",138,988,31,Muted);
    }
    static void Scenario(Graphics g,float t) {
        Chart(g,t);float a=Fade(t,0,.8f),dy=48*(1-a);
        Text(g,"Mainkan",92,1168+dy,104,A(Ink,a),true);
        Text(g,"skenariomu.",92,1279+dy,104,A(Ink,a),true);
        float b=Fade(t,.6f,1.4f);
        Text(g,"Eksplorasi grafik dan",92,1474,48,A(Muted,b));
        Text(g,"keputusan secara fiktif.",92,1535,48,A(Muted,b));
    }
    static void Closing(Graphics g,float t) {
        float a=Fade(t,0,1.2f),sz=270*(.72f+.28f*a);float x=540-sz/2,y=510-sz/2;
        Glow(g,new RectangleF(300,270,480,480),C(57,42,99),Color.FromArgb(0,15,12,25),new PointF(540,510));
        var st=g.Save();g.TranslateTransform(540,510);g.RotateTransform(-22*(1-a));g.TranslateTransform(-540,-510);
        var rect=new RectangleF(x,y,sz,sz);using(var p=Rounded(rect,sz*.26f))using(var br=new LinearGradientBrush(rect,C(212,192,255),C(90,68,143),50f))g.FillPath(br,p);
        Text(g,"R.",x,y+sz*.19f,sz*.53f,C(25,17,37),true,StringAlignment.Center,sz);g.Restore(st);
        float e=Fade(t,.2f,1),dy=55*(1-e);
        Text(g,"ROLEPLAY",92,810+dy,128,A(Ink,e),true,StringAlignment.Center,896);
        Text(g,"LAB.",92,948+dy,128,A(Ink,e),true,StringAlignment.Center,896);
        float b=Fade(t,.9f,1.8f);
        Text(g,"Real imagination.",92,1185,52,A(Lilac,b),true,StringAlignment.Center,896);
        Text(g,"Zero real money.",92,1252,52,A(Lilac,b),true,StringAlignment.Center,896);
        Text(g,"Buat seru-seruan aja.",92,1431,42,A(Muted,Fade(t,1.7f,2.4f)),false,StringAlignment.Center,896);
    }
    static void Draw(Bitmap bmp,float t) {
        using(var g=Graphics.FromImage(bmp)) {
            g.SmoothingMode=SmoothingMode.AntiAlias;g.InterpolationMode=InterpolationMode.HighQualityBicubic;g.TextRenderingHint=TextRenderingHint.AntiAliasGridFit;g.ScaleTransform(S,S);
            Base(g);if(t<5)Opening(g,t);else if(t<13)Scenario(g,t-5);else Closing(g,t-13);Label(g);
        }
    }

    [DllImport("mfplat.dll")] static extern int MFStartup(int version,int flags);
    [DllImport("mfplat.dll")] static extern int MFShutdown();
    [DllImport("mfplat.dll")] static extern int MFCreateMediaType(out IMFMediaType type);
    [DllImport("mfplat.dll")] static extern int MFCreateMemoryBuffer(int length,out IMFMediaBuffer buffer);
    [DllImport("mfplat.dll")] static extern int MFCreateSample(out IMFSample sample);
    [DllImport("mfreadwrite.dll",CharSet=CharSet.Unicode)] static extern int MFCreateSinkWriterFromURL(string url,IntPtr stream,IntPtr attributes,out IMFSinkWriter writer);
    [DllImport("mfreadwrite.dll",CharSet=CharSet.Unicode)] static extern int MFCreateSourceReaderFromURL(string url,IntPtr attrs,out IMFSourceReader reader);
    static void Check(int hr) {if(hr<0)Marshal.ThrowExceptionForHR(hr);}
    static Guid Major=new Guid("48eba18e-f8c9-4687-bf11-0a74c9f96a8f"),Subtype=new Guid("f7e34c9a-42e8-4714-b74b-cb29d72c35e5"),Bitrate=new Guid("20332624-fb0d-4d9e-bd0d-cbf6786c102e"),Interlace=new Guid("e2724bb8-e676-4806-b4b2-a8d6efb44ccd"),FrameSize=new Guid("1652c33d-d6b2-4012-b834-72030849a37d"),FrameRate=new Guid("c459a2e8-3d2c-4e44-b132-fee5156c7bb0"),Aspect=new Guid("c6376a1e-8d0a-4027-be45-6d9a0ad39bb6");
    static Guid Video=new Guid("73646976-0000-0010-8000-00aa00389b71"),H264=new Guid("34363248-0000-0010-8000-00aa00389b71"),NV12=new Guid("3231564e-0000-0010-8000-00aa00389b71");
    static long Pack(int a,int b){return ((long)a<<32)|(uint)b;}
    static IMFMediaType MediaType(Guid subtype,bool output) {
        IMFMediaType mt;Check(MFCreateMediaType(out mt));var a=(IMFAttributes)mt;
        Check(a.SetGUID(ref Major,ref Video));Check(a.SetGUID(ref Subtype,ref subtype));
        Check(a.SetUINT64(ref FrameSize,Pack(W,H)));Check(a.SetUINT64(ref FrameRate,Pack(FPS,1)));Check(a.SetUINT64(ref Aspect,Pack(1,1)));Check(a.SetUINT32(ref Interlace,2));
        if(output)Check(a.SetUINT32(ref Bitrate,3200000));return mt;
    }
    static void ConvertNv12(Bitmap b,byte[] rgb,byte[] yuv) {
        BitmapData data=b.LockBits(new Rectangle(0,0,W,H),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);
        try {if(data.Stride==W*4)Marshal.Copy(data.Scan0,rgb,0,rgb.Length);else for(int y=0;y<H;y++)Marshal.Copy(IntPtr.Add(data.Scan0,y*data.Stride),rgb,y*W*4,W*4);}finally{b.UnlockBits(data);}
        for(int i=0,j=0;j<W*H;i+=4,j++){int B=rgb[i],G=rgb[i+1],R=rgb[i+2];yuv[j]=(byte)(((66*R+129*G+25*B+128)>>8)+16);}
        int offs=W*H;
        for(int y=0;y<H;y+=2){int a=y*W*4, bb=a+W*4;for(int x=0;x<W;x+=2){int i=a+x*4,j=bb+x*4;int B=(rgb[i]+rgb[i+4]+rgb[j]+rgb[j+4]+2)>>2,G=(rgb[i+1]+rgb[i+5]+rgb[j+1]+rgb[j+5]+2)>>2,R=(rgb[i+2]+rgb[i+6]+rgb[j+2]+rgb[j+6]+2)>>2;yuv[offs++]=(byte)(((-38*R-74*G+112*B+128)>>8)+128);yuv[offs++]=(byte)(((112*R-94*G-18*B+128)>>8)+128);}}
    }
    public static void Render(string file,int seconds,string stillPrefix) {
        Check(MFStartup(0x00020070,0));IMFSinkWriter writer=null;IMFMediaType output=null,input=null;
        try {
            Check(MFCreateSinkWriterFromURL(file,IntPtr.Zero,IntPtr.Zero,out writer));
            output=MediaType(H264,true);input=MediaType(NV12,false);int stream;
            Check(writer.AddStream(output,out stream));Check(writer.SetInputMediaType(stream,input,IntPtr.Zero));Check(writer.BeginWriting());
            var rgb=new byte[W*H*4];var yuv=new byte[W*H*3/2];
            using(var bitmap=new Bitmap(W,H,PixelFormat.Format32bppArgb)) {
                for(int frame=0;frame<seconds*FPS;frame++) {
                    Draw(bitmap,frame/(float)FPS);
                    if(stillPrefix!=null && (frame==3*FPS||frame==9*FPS||frame==17*FPS))bitmap.Save(stillPrefix+frame+".png",ImageFormat.Png);
                    ConvertNv12(bitmap,rgb,yuv);IMFMediaBuffer buffer=null;IMFSample sample=null;
                    try {Check(MFCreateMemoryBuffer(yuv.Length,out buffer));IntPtr ptr;int max,cur;Check(buffer.Lock(out ptr,out max,out cur));try{Marshal.Copy(yuv,0,ptr,yuv.Length);}finally{Check(buffer.Unlock());}Check(buffer.SetCurrentLength(yuv.Length));Check(MFCreateSample(out sample));Check(sample.AddBuffer(buffer));long t=10000000L*frame/FPS,d=10000000L*(frame+1)/FPS-t;Check(sample.SetSampleTime(t));Check(sample.SetSampleDuration(d));Check(writer.WriteSample(stream,sample));}finally{if(sample!=null)Marshal.ReleaseComObject(sample);if(buffer!=null)Marshal.ReleaseComObject(buffer);}
                    if(frame%FPS==0)Console.WriteLine("Rendering "+(frame/FPS)+" / "+seconds+" s");
                }
            }
            Check(writer.FinalizeWriter());
        } finally {if(writer!=null)Marshal.ReleaseComObject(writer);if(output!=null)Marshal.ReleaseComObject(output);if(input!=null)Marshal.ReleaseComObject(input);MFShutdown();}
    }
    public static string Verify(string file) {
        Check(MFStartup(0x00020070,0));IMFSourceReader reader=null;IMFMediaType mt=null;
        try {
            Check(MFCreateSourceReaderFromURL(file,IntPtr.Zero,out reader));
            int videoStream=unchecked((int)0xfffffffc);Check(MFCreateMediaType(out mt));
            var attrs=(IMFAttributes)mt;Check(attrs.SetGUID(ref Major,ref Video));Check(attrs.SetGUID(ref Subtype,ref NV12));
            Check(reader.SetCurrentMediaType(videoStream,IntPtr.Zero,mt));
            int frames=0,bytes=0;long end=0;
            while(frames<1000) {
                IMFSample sample;int stream,flags;long ts;Check(reader.ReadSample(videoStream,0,out stream,out flags,out ts,out sample));
                if(sample!=null){try{int len;long dur;Check(sample.GetTotalLength(out len));Check(sample.GetSampleDuration(out dur));bytes=len;end=ts+dur;frames++;}finally{Marshal.ReleaseComObject(sample);}}
                if((flags&2)!=0)break;
            }
            return "Decoded video frames: "+frames+", duration: "+(end/10000000d).ToString("F2")+" s, decoded frame bytes: "+bytes;
        }finally{if(reader!=null)Marshal.ReleaseComObject(reader);if(mt!=null)Marshal.ReleaseComObject(mt);MFShutdown();}
    }

    [ComImport,Guid("44ae0fa8-ea31-4109-8d2e-4cae4997c555"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMFMediaType {}
    [ComImport,Guid("2cd2d921-c447-44a7-a13c-4adabfc247e3"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMFAttributes {
        [PreserveSig]int GetItem(ref Guid key,IntPtr val);[PreserveSig]int GetItemType(ref Guid key,out int type);[PreserveSig]int CompareItem(ref Guid key,IntPtr val,out int same);[PreserveSig]int Compare(IntPtr attrs,int match,out int same);
        [PreserveSig]int GetUINT32(ref Guid key,out int value);[PreserveSig]int GetUINT64(ref Guid key,out long value);[PreserveSig]int GetDouble(ref Guid key,out double value);[PreserveSig]int GetGUID(ref Guid key,out Guid value);
        [PreserveSig]int GetStringLength(ref Guid key,out int len);[PreserveSig]int GetString(ref Guid key,IntPtr value,int size,out int len);[PreserveSig]int GetAllocatedString(ref Guid key,out IntPtr value,out int len);[PreserveSig]int GetBlobSize(ref Guid key,out int size);[PreserveSig]int GetBlob(ref Guid key,IntPtr value,int size,out int len);[PreserveSig]int GetAllocatedBlob(ref Guid key,out IntPtr value,out int len);[PreserveSig]int GetUnknown(ref Guid key,ref Guid iid,out IntPtr value);
        [PreserveSig]int SetItem(ref Guid key,IntPtr val);[PreserveSig]int DeleteItem(ref Guid key);[PreserveSig]int DeleteAllItems();[PreserveSig]int SetUINT32(ref Guid key,int val);[PreserveSig]int SetUINT64(ref Guid key,long val);[PreserveSig]int SetDouble(ref Guid key,double val);[PreserveSig]int SetGUID(ref Guid key,ref Guid val);[PreserveSig]int SetString(ref Guid key,IntPtr val);[PreserveSig]int SetBlob(ref Guid key,IntPtr val,int size);[PreserveSig]int SetUnknown(ref Guid key,IntPtr val);[PreserveSig]int LockStore();[PreserveSig]int UnlockStore();[PreserveSig]int GetCount(out int count);[PreserveSig]int GetItemByIndex(int index,out Guid key,IntPtr val);[PreserveSig]int CopyAllItems(IntPtr dest);
    }
    [ComImport,Guid("045fa593-8799-42b8-bc8d-8968c6453507"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMFMediaBuffer {[PreserveSig]int Lock(out IntPtr ptr,out int max,out int current);[PreserveSig]int Unlock();[PreserveSig]int GetCurrentLength(out int len);[PreserveSig]int SetCurrentLength(int len);[PreserveSig]int GetMaxLength(out int len);}
    [ComImport,Guid("c40a00f2-b93a-4d80-ae8c-5a1c634f58e4"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMFSample {
        [PreserveSig]int A01();[PreserveSig]int A02();[PreserveSig]int A03();[PreserveSig]int A04();[PreserveSig]int A05();[PreserveSig]int A06();[PreserveSig]int A07();[PreserveSig]int A08();[PreserveSig]int A09();[PreserveSig]int A10();[PreserveSig]int A11();[PreserveSig]int A12();[PreserveSig]int A13();[PreserveSig]int A14();[PreserveSig]int A15();[PreserveSig]int A16();[PreserveSig]int A17();[PreserveSig]int A18();[PreserveSig]int A19();[PreserveSig]int A20();[PreserveSig]int A21();[PreserveSig]int A22();[PreserveSig]int A23();[PreserveSig]int A24();[PreserveSig]int A25();[PreserveSig]int A26();[PreserveSig]int A27();[PreserveSig]int A28();[PreserveSig]int A29();[PreserveSig]int A30();
        [PreserveSig]int GetSampleFlags(out int flags);[PreserveSig]int SetSampleFlags(int flags);[PreserveSig]int GetSampleTime(out long time);[PreserveSig]int SetSampleTime(long time);[PreserveSig]int GetSampleDuration(out long duration);[PreserveSig]int SetSampleDuration(long duration);[PreserveSig]int GetBufferCount(out int count);[PreserveSig]int GetBufferByIndex(int index,out IMFMediaBuffer buffer);[PreserveSig]int ConvertToContiguousBuffer(out IMFMediaBuffer buffer);[PreserveSig]int AddBuffer(IMFMediaBuffer buffer);[PreserveSig]int RemoveBufferByIndex(int index);[PreserveSig]int RemoveAllBuffers();[PreserveSig]int GetTotalLength(out int length);[PreserveSig]int CopyToBuffer(IMFMediaBuffer buffer);
    }
    [ComImport,Guid("3137f1cd-fe5e-4805-a5d8-fb477448cb3d"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMFSinkWriter {[PreserveSig]int AddStream(IMFMediaType output,out int index);[PreserveSig]int SetInputMediaType(int index,IMFMediaType input,IntPtr attrs);[PreserveSig]int BeginWriting();[PreserveSig]int WriteSample(int index,IMFSample sample);[PreserveSig]int SendStreamTick(int index,long time);[PreserveSig]int PlaceMarker(int index,IntPtr context);[PreserveSig]int NotifyEndOfSegment(int index);[PreserveSig]int Flush(int index);[PreserveSig]int FinalizeWriter();}
    [ComImport,Guid("70ae66f2-c809-4e4f-8915-bdcb406b7993"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMFSourceReader {[PreserveSig]int GetStreamSelection(int index,out int selected);[PreserveSig]int SetStreamSelection(int index,int selected);[PreserveSig]int GetNativeMediaType(int index,int typeIndex,out IMFMediaType type);[PreserveSig]int GetCurrentMediaType(int index,out IMFMediaType type);[PreserveSig]int SetCurrentMediaType(int index,IntPtr reserved,IMFMediaType type);[PreserveSig]int SetCurrentPosition(ref Guid format,IntPtr position);[PreserveSig]int ReadSample(int index,int control,out int actual,out int flags,out long timestamp,out IMFSample sample);[PreserveSig]int Flush(int index);}
}
