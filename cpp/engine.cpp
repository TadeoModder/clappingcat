// ClappingCat en C++ sin librerías: compila a WebAssembly y, para pruebas, nativo.
typedef unsigned long long u64;
extern "C" double now();
#include "net.h"
namespace {
int useNet=0,lastScore=0; // red apagada: no demostró ganar más
const int VAL[7]={0,100,320,335,500,950,0}, MATE=30000;
const int OFF[7][8]={{0},{0},{-33,-31,-18,-14,14,18,31,33},{-17,-15,15,17},{-16,-1,1,16},{-17,-16,-15,-1,1,15,16,17},{-17,-16,-15,-1,1,15,16,17}}, ND[7]={0,0,8,4,4,8,8};
int b[128], side, castle, ep, half, king[2], sp; u64 hsh, Z[13][128], Zs, Zc[16], Ze[128];
struct Undo{int m,cap,castle,ep,half;u64 h;} st[2048];
struct TTE{u64 k;int m;short v;signed char d,f;} tt[1<<22];
int killer[128], hist[128*128]; long nodes; double limit; bool stop; int rootBest, depthDone;
inline int ab_(int x){return x<0?-x:x;}
inline int who(int c){return c>0?0:1;}
void init(){u64 s=88172645463325252ULL;auto r=[&]{s^=s<<13;s^=s>>7;s^=s<<17;return s;};
  for(auto&p:Z)for(u64&v:p)v=r();Zs=r();for(u64&v:Zc)v=r();for(u64&v:Ze)v=r();}
void reset(){const int back[8]={4,2,3,5,6,3,2,4};for(int&x:b)x=0;
  for(int f=0;f<8;f++){b[f]=-back[f];b[16+f]=-1;b[96+f]=1;b[112+f]=back[f];}
  side=1;castle=15;ep=-1;half=0;sp=0;king[0]=116;king[1]=4;hsh=Zc[15];
  for(int s=0;s<128;s++)if(b[s])hsh^=Z[b[s]+6][s];}
bool attacked(int sq,int by){
  for(int d=15;d<=17;d+=2){int s=sq+d*by;if(!(s&0x88)&&b[s]==by)return true;}
  for(int t=2;t<=6;t++){if(t==5)continue;bool slide=t==3||t==4;for(int i=0;i<ND[t];i++){int s=sq+OFF[t][i];
    while(!(s&0x88)){int p=b[s];if(p){if(p==by*t||(slide&&p==by*5))return true;break;}if(!slide)break;s+=OFF[t][i];}}}
  return false;}
inline bool inCheck(){return attacked(king[who(side)],-side);}
inline int mk(int f,int t,int fl=0,int pr=0){return f|t<<7|fl<<14|pr<<17;}
int gen(int*out,bool caps){int n=0;
  for(int f=0;f<120;f++){if(f&0x88){f+=7;continue;}if(b[f]*side<=0)continue;int p=ab_(b[f]);
    if(p==1){int d=-16*side,last=side>0?0:7,start=side>0?6:1;
      auto pawn=[&](int t,int fl){if((t>>4)==last)for(int pr=5;pr>1;pr--)out[n++]=mk(f,t,fl,pr);else out[n++]=mk(f,t,fl);};
      int t=f+d;if(!(t&0x88)&&!b[t]&&(!caps||(t>>4)==last)){pawn(t,0);if((f>>4)==start&&!b[t+d]&&!caps)out[n++]=mk(f,t+d,2);}
      for(int x=d-1;x<=d+1;x+=2){t=f+x;if(t&0x88)continue;if(b[t]*side<0)pawn(t,0);else if(t==ep)out[n++]=mk(f,t,1);}
      continue;}
    for(int i=0;i<ND[p];i++){int t=f+OFF[p][i];while(!(t&0x88)){if(b[t]*side>0)break;if(b[t]||!caps)out[n++]=mk(f,t);if(b[t]||p==2||p==6)break;t+=OFF[p][i];}}
    if(p==6&&!caps&&f==(side>0?116:4)&&!attacked(f,-side)){int bit=side>0?0:2;
      if(castle&1<<bit&&!b[f+1]&&!b[f+2]&&b[f+3]==side*4&&!attacked(f+1,-side))out[n++]=mk(f,f+2,3);
      if(castle&2<<bit&&!b[f-1]&&!b[f-2]&&!b[f-3]&&b[f-4]==side*4&&!attacked(f-1,-side))out[n++]=mk(f,f-2,4);}
  }return n;}
inline void put(int s,int p){if(b[s])hsh^=Z[b[s]+6][s];b[s]=p;if(p)hsh^=Z[p+6][s];}
void unmake(){Undo&u=st[--sp];int m=u.m,f=m&127,t=m>>7&127,fl=m>>14&7;side=-side;
  int p=(m>>17)?side:b[t];b[f]=p;b[t]=u.cap;
  if(fl==1)b[t+16*side]=-side;if(fl==3){b[t+1]=b[t-1];b[t-1]=0;}if(fl==4){b[t-2]=b[t+1];b[t+1]=0;}
  if(ab_(p)==6)king[who(side)]=f;castle=u.castle;ep=u.ep;half=u.half;hsh=u.h;}
bool make(int m){int f=m&127,t=m>>7&127,fl=m>>14&7,pr=m>>17,p=b[f];
  st[sp++]={m,b[t],castle,ep,half,hsh};half=(ab_(p)==1||b[t])?0:half+1;
  put(t,pr?side*pr:p);put(f,0);
  if(fl==1)put(t+16*side,0);if(fl==3){put(t-1,b[t+1]);put(t+1,0);}if(fl==4){put(t+1,b[t-2]);put(t-2,0);}
  if(ab_(p)==6)king[who(side)]=t;
  hsh^=Zc[castle];const int cs[6]={116,119,112,4,7,0},cm[6]={3,1,2,12,4,8};for(int i=0;i<6;i++)if(f==cs[i]||t==cs[i])castle&=~cm[i];hsh^=Zc[castle];
  if(ep>=0)hsh^=Ze[ep];ep=fl==2?f-16*side:-1;if(ep>=0)hsh^=Ze[ep];
  side=-side;hsh^=Zs;if(attacked(king[who(-side)],side)){unmake();return false;}return true;}
bool drawn(){if(half>=100)return true;for(int i=sp-2;i>=0&&i>=sp-half;i-=2)if(st[i].h==hsh)return true;return false;}
// Red neuronal 768 -> 16 -> 1: corrige la evaluación escrita a mano
float neural(){float h[16];for(int j=0;j<16;j++)h[j]=NB[j];
  for(int q=0;q<120;q++){if(q&0x88){q+=7;continue;}int p=b[q];if(!p)continue;
    const float*w=NW[((p>0?0:6)+ab_(p)-1)*64+(q>>4)*8+(q&7)];for(int j=0;j<16;j++)h[j]+=w[j];}
  float o=0;for(int j=0;j<16;j++){float x=h[j]<0?0:h[j]>1?1:h[j];o+=x*NO[j];}return o;}
int eval(){int s=0,heavy=0,pf[2][10]={{0}},bish[2]={0},n[2]={0};
  for(int q=0;q<120;q++){if(q&0x88){q+=7;continue;}int t=ab_(b[q]);if(!t)continue;int c=who(b[q]);n[c]++;if(t>1&&t<6)heavy+=VAL[t];if(t==1)pf[c][(q&7)+1]++;if(t==3)bish[c]++;}
  bool end=heavy<2600;int ph=heavy>6400?256:heavy*256/6400;auto mix=[&](int mg,int eg){return (mg*ph+eg*(256-ph))/256;};
  for(int q=0;q<120;q++){if(q&0x88){q+=7;continue;}int t=ab_(b[q]);if(!t)continue;int c=who(b[q]),f=q&7,r=c?q>>4:7-(q>>4);
    int mid=(14-ab_(2*f-7)-ab_(2*r-7))/2,v=VAL[t];
    if(t==1){v+=mix(r*r,r*r*4)+((f==3||f==4)?r*6:0);if(pf[c][f+1]>1)v-=12;if(!pf[c][f]&&!pf[c][f+2])v-=12;
      if(!pf[1-c][f]&&!pf[1-c][f+1]&&!pf[1-c][f+2])v+=mix(r*r*2,r*r*6);}
    else if(t==6){v+=mix(-mid*10-r*15,mid*12);if(!end)for(int d=-1;d<2;d++){int x=q+(c?16:-16)+d;if(!(x&0x88)&&b[x]==(c?-1:1))v+=14;}}
    else{v+=mid*(t==2?9:t==3?5:t==5?2:0);if((t==2||t==3)&&!r)v-=18;
      if(t==4){if(!pf[c][f+1])v+=pf[1-c][f+1]?12:24;if(r==6)v+=20;}
      if(t==3||t==4)for(int i=0;i<4;i++){int x=q+OFF[t][i];while(!(x&0x88)&&!b[x]){v+=3;x+=OFF[t][i];}}
      if(!end){int k=king[1-c],a=ab_((k&7)-f),d=ab_((k>>4)-(q>>4)),m=a>d?a:d;if(m<4)v+=(4-m)*9;}}
    s+=c?-v:v;}
  for(int c=0;c<2;c++)if(n[1-c]==1&&heavy){int k=king[1-c],m=king[c];
    int v=(ab_(2*(k&7)-7)+ab_(2*(k>>4)-7))*20+(14-ab_((k&7)-(m&7))-ab_((k>>4)-(m>>4)))*20;s+=c?-v:v;}
  s+=(bish[0]>1?35:0)-(bish[1]>1?35:0);return (s+(useNet?(int)(neural()*0.25f):0))*side+12;}
void order(int*l,int*sc,int n,int hm,int ply){for(int i=0;i<n;i++){int m=l[i],f=m&127,t=m>>7&127;
  sc[i]=m==hm?1<<30:b[t]?(1<<24)+ab_(b[t])*16-ab_(b[f]):(m>>17)?1<<23:killer[ply]==m?1<<22:hist[f<<7|t];}}
inline int pick(int*l,int*sc,int n,int i){int k=i;for(int j=i+1;j<n;j++)if(sc[j]>sc[k])k=j;int m=l[k],v=sc[k];l[k]=l[i];sc[k]=sc[i];l[i]=m;sc[i]=v;return m;}
int quiet(int a,int beta,int ply){nodes++;int e=eval();if(e>=beta||ply>100)return e;if(e>a)a=e;
  int l[256],sc[256],n=gen(l,true);order(l,sc,n,0,ply);
  for(int i=0;i<n;i++){int m=pick(l,sc,n,i),f=m&127,t=m>>7&127;int c=ab_(b[t]);
    if(!(m>>17)){if(e+VAL[c]+200<a)continue;if(c&&VAL[c]+50<VAL[ab_(b[f])]&&attacked(t,-side))continue;}
    if(!make(m))continue;int v=-quiet(-beta,-a,ply+1);unmake();if(v>=beta)return v;if(v>a)a=v;}
  return a;}
int search(int d,int a,int beta,int ply,bool canNull){
  if((++nodes&4095)==0&&depthDone&&now()>limit)stop=true;if(stop)return 0;
  if(ply&&drawn())return 0;bool chk=inCheck();if(chk&&ply<60)d++;if(d<=0||ply>100)return quiet(a,beta,ply);
  TTE&h=tt[hsh&((1<<22)-1)];int hm=0;
  if(h.k==hsh){hm=h.m;int v=h.v;if(v>MATE-200)v-=ply;if(v<200-MATE)v+=ply;
    if(ply&&h.d>=d&&(h.f==0||(h.f>0&&v>=beta)||(h.f<0&&v<=a)))return v;}
  if(!hm&&d>6&&ply)d--;
  bool quietNode=!chk&&ply&&ab_(beta)<MATE-200;
  if(quietNode&&d<=3){int e=eval();if(e-120*d>=beta)return e;}
  if(quietNode&&canNull&&d>2){bool big=false;for(int s=0;s<128;s++)if(b[s]*side>1&&b[s]*side<6)big=true;
    if(big){int oe=ep;u64 oh=hsh;int oh2=half;st[sp++].h=hsh;if(ep>=0)hsh^=Ze[ep];ep=-1;side=-side;hsh^=Zs;half=0;
      int v=-search(d-3-d/4,-beta,-beta+1,ply+1,false);sp--;side=-side;ep=oe;hsh=oh;half=oh2;if(v>=beta&&!stop)return beta;}}
  int l[256],sc[256],n=gen(l,false),legal=0,top=-MATE,best=0,a0=a;order(l,sc,n,hm,ply);
  for(int i=0;i<n;i++){int m=pick(l,sc,n,i),f=m&127,t=m>>7&127;bool q=!b[t]&&!(m>>17);
    if(!make(m))continue;legal++;int v;
    if(legal==1)v=-search(d-1,-beta,-a,ply+1,true);
    else{int red=0;if(d>2&&legal>3&&q&&!chk){int ld=31-__builtin_clz(d),ln=31-__builtin_clz(legal);red=1+ld*ln/5;if(red>d-2)red=d-2;}
      v=-search(d-1-red,-a-1,-a,ply+1,true);if(v>a&&(red||v<beta))v=-search(d-1,-beta,-a,ply+1,true);}
    unmake();if(stop)return 0;
    if(v>top){top=v;best=m;if(!ply)rootBest=m;}if(v>a)a=v;
    if(a>=beta){if(q){killer[ply]=m;hist[f<<7|t]+=d*d;}break;}}
  if(!legal)return chk?ply-MATE:0;
  int v=top>MATE-200?top+ply:top<200-MATE?top-ply:top;
  h={hsh,best,(short)v,(signed char)(d>127?127:d),(signed char)(top>=beta?1:top<=a0?-1:0)};return top;}
int pack(int m){return (m&127)|(m>>7&127)<<8|(m>>17)<<16;}
}
extern "C" {
void new_game(){init();reset();}
int play(int f,int t,int pr){int l[256],n=gen(l,false);for(int i=0;i<n;i++)if((l[i]&127)==f&&(l[i]>>7&127)==t&&(l[i]>>17)==pr)return make(l[i]);return 0;}
int think(int ms){double s=now();limit=s+ms;stop=false;depthDone=0;rootBest=0;nodes=0;int best=0;for(int&x:hist)x/=8;
  int v=0;for(int d=1;d<=100;d++){int w=d>4?35:MATE,lo=v-w<-MATE?-MATE:v-w,hi=v+w>MATE?MATE:v+w;
    for(;;){int r=search(d,lo,hi,0,false);if(stop||(r>lo&&r<hi)){v=r;break;}w*=4;if(r<=lo)lo=r-w<-MATE?-MATE:r-w;else hi=r+w>MATE?MATE:r+w;}if(stop)break;best=rootBest;depthDone=d;lastScore=v;if(ab_(v)>MATE-200||(ms>=20000?(d>=20&&now()>s+ms/8):now()>s+ms*.5))break;}
  return best?pack(best):-1;}
int depth(){return depthDone;}
int score(){return lastScore;}
long perft(int d){if(!d)return 1;int l[256],n=gen(l,false);long c=0;for(int i=0;i<n;i++)if(make(l[i])){c+=perft(d-1);unmake();}return c;}
}
#ifdef __wasm__
extern "C" void* memset(void*p,int v,__SIZE_TYPE__ n){unsigned char*d=(unsigned char*)p;while(n--)*d++=v;return p;}
extern "C" void* memcpy(void*p,const void*q,__SIZE_TYPE__ n){unsigned char*d=(unsigned char*)p;const unsigned char*s=(const unsigned char*)q;while(n--)*d++=*s++;return p;}
#endif
