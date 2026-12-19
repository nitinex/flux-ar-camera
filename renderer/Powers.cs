using System;
using System.Threading.Tasks;

class VFX {
 const int N=1080,H=540,L=N*N;
 float[] e=new float[L],w=new float[L],a=new float[L],b=new float[L];
 Random rand=new Random(829);
 double R,T,S,P,A,F;
 double U(){return rand.NextDouble();}
 static double sat(double x){return Math.Max(0,Math.Min(1,x));}
 static double sm(double x){x=sat(x);return x*x*(3-2*x);}
 static double g(double x){return Math.Exp(-x*x);}
 void dot(double x,double y,double r,double power,double ice){
 x+=H;y+=H;
 if(r<1.1){power*=r/1.1;r=1.1;}
 double rr=1/(r*r);
 for(int j=Math.Max(0,(int)(y-r));j<=Math.Min(N-1,y+r);j++){
 double k=1-(j-y)*(j-y)*rr;
 for(int i=Math.Max(0,(int)(x-r));i<=Math.Min(N-1,x+r);i++){
 double f=k-(i-x)*(i-x)*rr;
 if(f>0){int n=j*N+i;float v=(float)(power*f*f);e[n]+=v;w[n]+=v*(float)ice;}
 }}
 }
 double px,py;
 void stroke(int i,double x,double y,double r,double v,double ice){
 if(i>0){
 double dx=x-px,dy=y-py,d=Math.Sqrt(dx*dx+dy*dy);
 int m=1+(int)(d/Math.Max(.65,r*.52));
 double f=v*d/m/Math.Max(1.1,r);
 for(int j=0;j<m;j++){double t=(j+.5)/m;dot(px+dx*t,py+dy*t,r,f,ice);}
 }
 px=x;py=y;
 }
 void orb(){
 int h=(int)(R*1.42);
 for(int y=-h;y<=h;y++)for(int x=-h;x<=h;x++){
 double r=Math.Sqrt(x*x+y*y)/R;
 if(r>1.4)continue;
 double phi=Math.Atan2(y,x),z=Math.Sqrt(Math.Max(0,1-r*r));
 double u=Math.Sin(5*phi+14*z+T*10+1.2*Math.Sin(3*phi-T*6)),v=Math.Sin(7*phi-19*r-13*T+u*2);
 double mist=(.52+.23*u+.15*v+.1*Math.Sin(23*phi+50*r+T*18));
 double q=(.24+.58*mist)*z+(.35+.4*mist)*g((r-.93)/.11)+.85*g((r-.99)/.023)+.16*g((r-1)/.21);
 double hot=(2.9+S)*g(r/(.26+.04*S))+.6*g(r/.49);
 int n=(H+y)*N+H+x;e[n]=(float)(q+hot);w[n]=(float)(hot*(red?.37:.63));
 }
 // Parametric paths on tilted shells, with the far side attenuated by the volume.
 for(int j=0;j<143;j++){
 double d=j%2==0?1:-1,phase=U()*6.28+d*T*(5+U()*5),tilt=U()*2.6+.28;
 double axis=U()*6.28+d*T*(.65+U()),c=Math.Cos(axis),s=Math.Sin(axis);
 double rad=(j<99?.58+.43*U():1.01+U()*.26),len=.65+U()*3.65;
 double thick=.65+Math.Pow(U(),3)*4,bright=.19+U()*1.35,ice=U()*(red?.24:.49);
 if(j>=99){thick*=.54;bright*=.57;}
 for(int i=0;i<=100;i++){
 double f=i*.01,t=phase+d*len*f,lat=(f-.5)*.87+.11*Math.Sin(3*t+axis),rr=R*rad*(1+.021*Math.Sin(5*t+T*4+axis));
 double X=Math.Cos(t)*Math.Cos(lat),Y=Math.Sin(t)*Math.Cos(lat),Z=Math.Sin(lat);
 double yy=Y*Math.Cos(tilt)-Z*Math.Sin(tilt),zz=Y*Math.Sin(tilt)+Z*Math.Cos(tilt);
 double tap=Math.Sin(Math.PI*f);
 stroke(i,rr*(X*c-yy*s),rr*(X*s+yy*c),thick*tap,bright*(.09+.91*sm(.46+zz))*tap,ice);
 }}
 }
 void blur(float[] src,float[] dst,int r){
 for(int y=0;y<L;y+=N){
 double sum=0;
 for(int x=-r;x<N;x++){
 if(x+r<N)sum+=src[y+x+r];if(x>r)sum-=src[y+x-r-1];
 if(x>=0)dst[x*N+y/N]=(float)(sum/(2*r+1));
 }}
 }
 void glow(int r,float gain){
 blur(e,a,r);blur(a,b,r);blur(b,a,r);blur(a,b,r);
 for(int i=0;i<L;i++)bloom[i]+=gain*b[i];
 }
 float[] bloom=new float[L];
 static byte[] lut=new byte[65536];
 static byte tone(double x){return lut[(int)Math.Min(65535,Math.Max(0,x*4096))];}
 static int mode;
 bool blue,red;
 double merge;
 void field(){
 for(int j=0;j<410;j++){
 double t=(U()+T*(.45+U()*.86))%1,u=blue?1-t:t;
 double ang=U()*6.283+T*(blue?1.8:.21),z=2*U()-1;
 double len=.014+Math.Pow(U(),4)*.36,size=.6+Math.Pow(U(),4)*4;
 double v=(.3+U()*2)*Math.Sin(Math.PI*t);
 for(int i=0;i<=14;i++){
 double f=i/14.0,p=u+len*(1-f)*(blue?1:-1),r=R*.88+(P-R*.88)*p;
 double theta=ang-(blue?3.8*p:.13*p),x=r*Math.Cos(theta),y=r*Math.Sin(theta)*Math.Sqrt(1-z*z);
 stroke(i,x,y,size*(.12+.62*f),v*f*.69,.36);
 if(i==14)dot(x,y,size,v,.65);
 }}
 for(int j=0;j<86;j++){
 double phase=U()*6.28+T*(1+U()*3),start=U(),length=.35+U()*2.8,thick=.75+Math.Pow(U(),3)*5,lum=.12+U()*.78;
 double axis=blue?-.34+.15*Math.Sin(T*2)+.12*(U()-.5):U()*6.28+T*.6;
 double tilt=blue?.22+.23*U():.14+.84*U();
 for(int i=0;i<=100;i++){
 double f=i*.01,theta=phase+f*length;
 double r=R+(P-R)*(.04+.89*start)*(blue?1-.69*f:.8);
 double x=r*Math.Cos(theta),y=r*Math.Sin(theta)*tilt;
 double visibility=Math.Sin(theta)<0?sm((Math.Sqrt(x*x+y*y)/R-.92)*6):1;
 stroke(i,x*Math.Cos(axis)-y*Math.Sin(axis),x*Math.Sin(axis)+y*Math.Cos(axis),thick*Math.Sin(Math.PI*f),lum*visibility*(red?.25:1),.39);
 }}
 if(blue)return;
 for(int j=0;j<3;j++){
 double t=(T*(red?1.08:.63)+j/3.0)%1,r=R+(P-R)*t;
 for(int i=0;i<=500;i++){
 double theta=i*Math.PI/250;
 stroke(i,r*Math.Cos(theta),r*Math.Sin(theta),1.7+5*(1-t),Math.Sin(t*Math.PI)*(.56+.39*Math.Sin(5*theta+T*7)),.29);
 }}
 // Branching discharges with continuous time-varying displacement
 for(int j=0;j<23;j++){
 double angle=U()*6.283+T*(red?.41:-.5),len=.34+.65*U(),phase=T*(4+U()*6)+j*3;
 double lum=Math.Pow(.5+.5*Math.Sin(phase),3)*3.7,thick=1.3+U()*4;
 for(int branch=0;branch<2;branch++){
 for(int i=0;i<=64;i++){
 double f=i/64.0,t=branch==0?f:.41+.4*f;
 double r=R*.69+len*(P-R*.69)*t;
 double d=(Math.Sin(12*t+phase)+.5*Math.Sin(29*t+phase*2)+.24*Math.Sin(78*t-phase)+.14*Math.Sin(165*t+phase*3))*.066*P;
 if(branch==1)d+=f*P*.19*(j%2==0?1:-1);
 stroke(i,r*Math.Cos(angle)-d*Math.Sin(angle),r*Math.Sin(angle)+d*Math.Cos(angle),thick*(1-f*.95)/(1+branch),lum*(1-f*f)/(1+branch),.66);
 }}}
 }
 byte[] frame(int id){
 T=id/60.0;blue=mode==1;red=mode==0;
 double on=sm(T/1.45),off=sm((7.94-T)/1.03);
 merge=mode==2?sm((T-3.06)/.32):1;
 S=sm((T-3.03)/.89)*(.83+.17*sm((T-4)/2))*sm((7.76-T)/.94);
 double flash=g((T-3.32)/.165);
 R=(78+5*Math.Sin(T*7)+3*Math.Sin(T*13)+S*(blue?36:red?21:93)+flash*26)*(.13+.87*on)*(.09+.91*off);
 P=R+(207*on+S*(430-R-207))*off;
 if(mode==2)P*=.72+.28*sm((T-2.15)/1.01); F=sm(T/.86)*sm((7.94-T)/.8)*(1+flash*1.14+.12*S);
 byte[] rgb=new byte[L*3];if(F==0)return rgb;
 orb();
 if(blue){
 for(int y=-(int)R;y<=R;y++)for(int x=-(int)R;x<=R;x++){
 int n=(H+y)*N+H+x;double r=Math.Sqrt(x*x+y*y)/R;
 float k=(float)sm((r-.39)/.36);
 e[n]=e[n]*k+(float)(2*g((r-.57)/.041));w[n]*=k;
 }}
 field();
 if(!blue){
 for(int j=0;j<4;j++){
 double angle=j*Math.PI/2+.13*Math.Sin(T*3),len=P*(j%2==0?.96:.49);
 for(int i=0;i<180;i++){
 double t=i/180.0;
 stroke(i,len*t*Math.Cos(angle),len*t*Math.Sin(angle),1+R*.04*(1-t),2.6*Math.Pow(1-t,3),.72);
 }}}
 glow(3,.52f);glow(16,.6f);glow(54,.76f);
 double theta2=.52*Math.Sin(T*2.2)+T*1.65;
 int dx=(int)(188*Math.Cos(theta2)*(1-sm((T-2.01)/1.15))),dy=(int)(188*Math.Sin(theta2)*(1-sm((T-2.01)/1.15)));
 for(int i=0;i<L;i++){
 int x=i%N-H,y=i/N-H;
 double q=e[i],h=w[i],l=bloom[i],f=F*sm((525-Math.Max(Math.Abs(x),Math.Abs(y)))/94.0);
 double r=q*1.85+l*1.64,bq=.025*q+.018*l+.75*h,gr=.042*q+.02*l+.91*h;
 if(blue){r=.038*q+.009*l+.84*h;gr=.54*q+.27*l+.79*h;bq=1.84*q+1.66*l;}
 if(mode==2){
 r=(.69*q+.43*l+.88*h)*merge;gr=(.12*q+.037*l+1.05*h)*merge;bq=(1.92*q+1.54*l)*merge;
 if(merge<1){
 for(int j=-1;j<=1;j+=2){
 int xx=x+dx*j,yy=y+dy*j;
 if(Math.Abs(xx)>=H||Math.Abs(yy)>=H)continue;
 int n=H+xx+(H+yy)*N;if(j<0)n=L-1-n;
 q=e[n]*(1-merge);l=bloom[n]*(1-merge);h=w[n]*(1-merge);
 r+=j<0?1.8*q+1.66*l:.04*q+.7*h;
 gr+=j<0?.04*q+.83*h:.47*q+.29*l+.79*h;
 bq+=j<0?.03*q+.65*h:1.85*q+1.68*l;
 }}}
 rgb[i*3]=tone(f*r);rgb[i*3+1]=tone(f*gr);rgb[i*3+2]=tone(f*bq);
 }
 return rgb;
 }
 static void Main(string[] args){
 for(int i=0;i<lut.Length;i++)lut[i]=(byte)(255.49*(1-Math.Exp(-i/4096.0)));
 mode=int.Parse(args[2]);var o=Console.OpenStandardOutput();int start=int.Parse(args[0]),end=int.Parse(args[1]);
 for(int n=start;n<end;n+=6){
 byte[][] frames=new byte[Math.Min(6,end-n)][];
 Parallel.For(0,frames.Length,j=>frames[j]=new VFX().frame(n+j));
 foreach(var f in frames)o.Write(f,0,f.Length);
 if(n%60==0)Console.Error.WriteLine(n);
 }}
}



