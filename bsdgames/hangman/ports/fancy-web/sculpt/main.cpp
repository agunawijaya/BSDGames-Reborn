#include "count.h"
#ifdef WOLF
#include "wolf.h"
#endif
#include "poses.h"
#include "captain.h"
#include "doktor.h"
int main(int c,char**v){ for(int i=1;i<c;i++){std::string n=v[i];fprintf(stderr,"%s\n",v[i]);vector<Mesh> ms;if(!captain(n,ms)&&!doktor(n,ms))ms=make(n);write(("out/"+n+".bin").c_str(),ms);} }
