// Prueba nativa. Con argumentos "ms jugada..." responde la jugada elegida (para partidas de prueba).
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include "engine.cpp"
extern "C" double now(){return std::chrono::duration<double,std::milli>(std::chrono::steady_clock::now().time_since_epoch()).count();}
static int sq(const char*s){return (8-(s[1]-'0'))*16+s[0]-'a';}
// "gen semilla segundos": partidas contra sí mismo para entrenar la red
static void generate(unsigned seed,double secs){useNet=0;srand(seed);double t0=now();
  while(now()-t0<secs*1000){new_game();int res=0,n=0;static char rows[400][220];static int sc[400],ev[400],nr;nr=0;
    for(;n<200;n++){int l[256],c=gen(l,false),lg=0;for(int i=0;i<c;i++)if(make(l[i])){unmake();l[lg++]=l[i];}
      if(!lg){if(inCheck())res=-side;break;}if(drawn())break;
      if(n<8){make(l[rand()%lg]);continue;}
      think(12);int w=lastScore*side;if(ab_(w)>1200){res=w>0?1:-1;break;}
      if(!inCheck()&&nr<400){char*o=rows[nr];for(int q=0;q<120;q++){if(q&0x88){q+=7;continue;}int p=b[q];if(p)o+=sprintf(o,"%d ",((p>0?0:6)+abs(p)-1)*64+(q>>4)*8+(q&7));}
        sc[nr]=w;ev[nr]=(eval()-12)*side;nr++;}
      make(rootBest);}
    for(int i=0;i<nr;i++)printf("%s| %d %d %d\n",rows[i],sc[i],ev[i],res);fflush(stdout);}}
// Carga una posición FEN para las pruebas
static void fen(const char*f){new_game();for(int&x:b)x=0;hsh=0;int s=0;
  for(;*f!=' ';f++){if(*f=='/')s+=8;else if(*f<='8')s+=*f-'0';else{int t=strchr(" pnbrqk",*f|32)-" pnbrqk";b[s]=*f<'a'?t:-t;if(t==6)king[*f<'a'?0:1]=s;hsh^=Z[b[s]+6][s];s++;}}
  side=f[1]=='w'?1:-1;if(side<0)hsh^=Zs;castle=0;for(f+=3;*f&&*f!=' ';f++){const char*p=strchr("KQkq",*f);if(p)castle|=1<<(p-"KQkq");}hsh^=Zc[castle];}
static int tests(){int bad=0;
  struct P{const char*f;int d;long n;}ps[]={{"r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -",3,97862},{"8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -",5,674624},{"rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -",3,62379}};
  for(auto&p:ps){fen(p.f);long n=perft(p.d);printf("perft %ld %s\n",n,n==p.n?"OK":"MAL");bad|=n!=p.n;}
  struct M{const char*f,*best;}ms[]={{"6k1/5ppp/8/8/8/8/5PPP/R5K1 w - -","a1a8"},{"r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq -","h5f7"},{"4k3/8/8/3q4/8/8/8/3RK3 w - -","d1d5"}};
  for(auto&p:ms){fen(p.f);int m=think(1000),f=m&255,t=m>>8&255;char u[5]={char('a'+(f&7)),char('8'-(f>>4)),char('a'+(t&7)),char('8'-(t>>4)),0};
    bool ok=!strcmp(u,p.best);printf("táctica %s %s\n",u,ok?"OK":"MAL");bad|=!ok;}
  new_game();return bad;}
int main(int argc,char**argv){new_game();
  if(argc<2&&tests())return 1;
  if(argc>3&&argv[1][0]=='g'){generate(atoi(argv[2]),atof(argv[3]));return 0;}
  if(argc<2){long n=perft(4);printf("perft(4)=%ld\n",n);if(n!=197281)return 1;double t=now();think(3000);printf("profundidad %d, %.0f nodos/s\n",depth(),nodes/(now()-t)*1000);return 0;}
  for(int i=2;i<argc;i++)if(!play(sq(argv[i]),sq(argv[i]+2),argv[i][4]?atoi(argv[i]+4):0))return 2;
  int m=think(atoi(argv[1]));if(m<0)return 3;int f=m&255,t=m>>8&255,p=m>>16;
  printf("%c%d%c%d",'a'+(f&7),8-(f>>4),'a'+(t&7),8-(t>>4));if(p)printf("%d",p);}
