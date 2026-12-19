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
 int n=(H+y)*N+H+x;e[n]=(float)(q+hot);w[n]=(float)(hot*.61);
 }
 // Parametric paths on tilted shells, with the far side attenuated by the volume.
 for(int j=0;j<143;j++){
 double d=j%2==0?1:-1,phase=U()*6.28+d*T*(5+U()*5),tilt=U()*2.6+.28;
 double axis=U()*6.28+d*T*(.65+U()),c=Math.Cos(axis),s=Math.Sin(axis);
 double rad=(j<99?.58+.43*U():1.01+U()*.26),len=.65+U()*3.65;
 double thick=.65+Math.Pow(U(),3)*4,bright=.19+U()*1.35,ice=U()*.71;
 if(j>=99){thick*=.54;bright*=.57;}
 for(int i=0;i<=100;i++){
 double f=i*.01,t=phase+d*len*f,lat=(f-.5)*.87+.11*Math.Sin(3*t+axis),rr=R*rad*(1+.021*Math.Sin(5*t+T*4+axis));
 double X=Math.Cos(t)*Math.Cos(lat),Y=Math.Sin(t)*Math.Cos(lat),Z=Math.Sin(lat);
 double yy=Y*Math.Cos(tilt)-Z*Math.Sin(tilt),zz=Y*Math.Sin(tilt)+Z*Math.Cos(tilt);
 double tap=Math.Sin(Math.PI*f);
 stroke(i,rr*(X*c-yy*s),rr*(X*s+yy*c),thick*tap,bright*(.09+.91*sm(.46+zz))*tap,ice);
 }}
 }
 void blades(){
 if(S<=.001)return;
 int h=(int)(P+2);
 for(int y=-h;y<=h;y++)for(int x=-h;x<=h;x++){
 double r=Math.Sqrt(x*x+y*y),u=(r-.54*R)/(P-.54*R);
 if(u<=0||u>=1)continue;
 double t=Math.Atan2(y,x)-A+.65*(1-u)*(1-u)+.09*(1-u);
 t-=Math.Floor(t/(Math.PI/2)+.5)*(Math.PI/2);
 double width=(.009+.695*Math.Pow(1-u,1.35))*sm((1-u)*30);
 double f=(t+.13*width)/width;
 if(f< -2.3||f>.28)continue;
 double m=sm(u*4)*sm((1-u)*34)*S;
 double rib=Math.Sin(f*34+5*u+2*T)+.6*Math.Sin(f*79-12*u-6*T);
 double q=(.64+.15*rib)*sm((f+1)*2)*sm(-f*16)+1.8*g(f/.07)+.6*g((f+.84)/.044)+.21*g((f+.51)/.83);
 int n=(H+y)*N+H+x;e[n]+=(float)(q*m);w[n]+=(float)(q*m*.88);
 }
 for(int k=0;k<4;k++)for(int j=0;j<31;j++){
 double offset=j==0?0:U()*1.48-.09,start=U()*.34,end=j==0?1:.48+U()*.51;
 double power=j==0?3:.18+U()*1.23,thick=j==0?3:.6+U()*1.75;
 for(int i=0;i<=86;i++){
 double f=i/86.0,u=start+(end-start)*f,r=.54*R+(P-.54*R)*u;
 double t=A+k*Math.PI/2-.65*(1-u)*(1-u)-.09*(1-u)-(.13+offset)*(.009+.695*Math.Pow(1-u,1.35))+.014*Math.Sin(10*u+T*9+j)*offset;
 stroke(i,r*Math.Cos(t),r*Math.Sin(t),thick*Math.Sin(Math.PI*f),power*S,.85);
 }}
 }
 void wind(){
 for(int j=0;j<63;j++){
 double z=U(),p=U()*6.28+T*(j%3==0?-1:1)*(2+4*U()),len=.21+U()*1.56;
 double rad=(j<15?1.32+z*.5:1.3)*(R)+(P-R)*(j<15?.05:.04+.95*z);
 double bright=(.14+.96*U())*(j<15?.48+.52*S:S),thick=.6+2.2*Math.Pow(U(),3);
 double tilt=j%5==0?.48:.96,axis=j*3.4+.7*T;
 for(int i=0;i<=100;i++){
 double f=i*.01,t=p+f*len,rr=rad*(1+.07*(f-.5)),x=Math.Cos(t)*rr,y=Math.Sin(t)*rr*tilt;
 stroke(i,x*Math.Cos(axis)-y*Math.Sin(axis),x*Math.Sin(axis)+y*Math.Cos(axis),thick*Math.Sin(Math.PI*f),bright*(.65+.35*Math.Sin(t)),.53);
 }}
 for(int j=0;j<440;j++){
 double u=(U()+T*(.48+U()))%1,angle=U()*6.28+T*(j%2==0?1:-1)*1.8,depth=U()*2-1;
 double r=R*(1+u*.93)+S*u*(P-R)*.82;
 double size=.64+Math.Pow(U(),4)*3.5,lum=(.4+U()*2)*Math.Sin(Math.PI*u)*(j<95?1:S);
 double len=U()*U()*(.08+.32*S),spin=.7*U();
 for(int i=0;i<=10;i++){
 double f=i*.1,t=angle+f*spin*len,rr=r*(1-len*(1-f)),x=Math.Cos(t)*rr,y=Math.Sin(t)*rr*Math.Sqrt(1-depth*depth);
 stroke(i,x,y,size*(.15+.65*f),lum*f,.46);
 if(i==10)dot(x,y,size,lum,.62);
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
 byte[] frame(int id){
 T=id/60.0;double on=sm(T/1.28),off=sm((7.94-T)/.99);
 S=sm((T-3)/1.19)*(.82+.18*sm((T-4.2)/1.8))*sm((7.67-T)/.88);
 double surge=g((T-3.38)/.19);
 R=(106+6*Math.Sin(8*T)+3*Math.Sin(15*T)-17*S+14*surge)*(.11+.89*on)*(.12+.88*off);
 P=R+(403-R)*S+29*surge;
 A=Math.PI/4+2*Math.PI*(2.25*(T-6)+.16*Math.Pow(Math.Min(0,T-6),2));
 F=sm(T/.79)*sm((7.92-T)/.77)*(1+.43*surge+.1*S);
 byte[] rgb=new byte[L*3];if(F==0)return rgb;
 orb();blades();wind();glow(3,.46f);glow(15,.48f);glow(49,.63f);
 for(int i=0;i<L;i++){
 double q=e[i],h=w[i],l=bloom[i],f=F*sm((540-Math.Max(Math.Abs(i%N-H),Math.Abs(i/N-H)))/93.0);
 rgb[i*3]=tone(f*(.083*q+.88*h+.045*l));
 rgb[i*3+1]=tone(f*(.83*q+.55*h+.48*l));
 rgb[i*3+2]=tone(f*(1.65*q+.55*h+1.36*l));
 }
 return rgb;
 }
 static void Main(string[] args){
 for(int i=0;i<lut.Length;i++)lut[i]=(byte)(255.49*(1-Math.Exp(-i/4096.0)));
 var o=Console.OpenStandardOutput();int start=int.Parse(args[0]),end=int.Parse(args[1]);
 for(int n=start;n<end;n+=6){
 byte[][] frames=new byte[Math.Min(6,end-n)][];
 Parallel.For(0,frames.Length,j=>frames[j]=new VFX().frame(n+j));
 foreach(var f in frames)o.Write(f,0,f.Length);
 if(n%60==0)Console.Error.WriteLine(n);
 }}
}


