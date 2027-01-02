#pragma once
// lunge: reaching forward with both hands, one leg driving behind
inline CountPose lunge(){CountPose P;P.pelvis=at(V(0,.86f,-.02f),12,10);P.chest=at(V(.01f,1.215f,.085f),6,20);P.head=at(V(.015f,1.535f,.215f),4,6);
  setH(P.h[0],V(.17f,1.36f,.66f),V(-.05f,.12f,1),V(0,-1,.1f),-16,26,26,13);setH(P.h[1],V(-.15f,1.30f,.56f),V(.02f,.10f,1),V(0,-1,.1f),-12,24,30,13);P.elbow[0]=V(.8f,-.7f,0);P.elbow[1]=V(-.8f,-.7f,0);
  P.foot[0]=V(.13f,0,.36f);P.fyaw[0]=8;P.foot[1]=V(-.16f,.03f,-.50f);P.fyaw[1]=-28;P.fpitch[1]=14;P.knee[0]=V(.15f,0,1);P.knee[1]=V(-.3f,0,1);P.wind=V(0,1.5f,-5.5f);P.gust=1.0f;P.spread=5.5f;P.mouth=0;return P;}
// rising: upright in the coffin, hands like claws, the cape hanging close
inline CountPose rise(){CountPose P;P.pelvis=at(V(0,.985f,0));P.chest=at(V(0,1.345f,.01f),0,2);P.head=at(V(.012f,1.688f,.050f),-13,13,5);
  setH(P.h[0],V(.335f,.985f,.20f),V(.15f,-.75f,.75f),V(-.35f,-.35f,-.55f),12,34,28,12);setH(P.h[1],V(-.335f,1.02f,.22f),V(-.15f,-.70f,.80f),V(.35f,-.35f,-.55f),14,36,28,12);P.elbow[0]=V(1,-.2f,-.7f);P.elbow[1]=V(-1,-.2f,-.7f);
  P.foot[0]=V(.11f,0,.03f);P.foot[1]=V(-.11f,0,-.02f);P.fyaw[0]=14;P.fyaw[1]=-14;P.knee[0]=V(.1f,0,1);P.knee[1]=V(-.1f,0,1);P.wind=V(.3f,0,-1.4f);P.gust=.5f;P.spread=1.2f;P.mouth=0;P.brow=1.3f;return P;}
// the grip: the far arm straight out at the wolf's throat, the near one drawn back with its claws open
inline CountPose grip(){CountPose P;P.pelvis=at(V(0,.90f,-.03f),16,8);P.chest=at(V(0,1.262f,.055f),26,12);P.head=at(V(.0f,1.598f,.150f),4,-7);
  setH(P.h[1],V(-.05f,1.600f,.600f),V(.10f,.35f,.95f),V(.70f,-.25f,.25f),30,44,32,12,18);setH(P.h[0],V(.50f,1.19f,-.10f),V(.35f,.25f,.60f),V(-.35f,-.45f,.75f),14,40,34,14);P.elbow[0]=V(.7f,-.2f,-1.f);P.elbow[1]=V(-.9f,-.6f,0);
  P.foot[0]=V(.15f,0,.27f);P.fyaw[0]=12;P.foot[1]=V(-.17f,.01f,-.36f);P.fyaw[1]=-26;P.fpitch[1]=6;P.knee[0]=V(.2f,0,1);P.knee[1]=V(-.3f,0,1);P.wind=V(-.2f,1.2f,-4.4f);P.gust=.9f;P.spread=3.2f;P.mouth=.45f;return P;}
// the last scene: the cape swept up in one hand, the other reaching out of the picture, fangs bare
inline CountPose strike(){CountPose P;P.pelvis=at(V(0,.95f,0),0,6);P.chest=at(V(0,1.300f,.06f),8,14,-3);P.head=at(V(0,1.632f,.175f),0,9,4);
  setH(P.h[0],V(.52f,1.70f,.20f),V(.35f,.75f,.45f),V(-.35f,-.25f,.9f),48,58,40,4,30);setH(P.h[1],V(-.235f,1.400f,.640f),V(.10f,.42f,.95f),V(.12f,-.9f,.40f),-8,30,30,15);P.elbow[0]=V(.7f,-.7f,-.2f);P.elbow[1]=V(-.9f,-.6f,0);
  P.foot[0]=V(.13f,0,-.15f);P.foot[1]=V(-.13f,0,.2f);P.knee[0]=V(.1f,0,1);P.knee[1]=V(-.1f,0,1);P.wind=V(.5f,.5f,-2.6f);P.gust=.7f;P.spread=3.f;P.mouth=1.f;P.brow=1.25f;P.holdHand=0;P.holdAt=.86f;return P;}
inline vector<Mesh> make(std::string n){ if(n=="lunge")return buildCount(lunge());if(n=="rise")return buildCount(rise());if(n=="grip")return buildCount(grip());if(n=="strike")return buildCount(strike());
  if(n=="hand"){Hand h;setH(h,V(0,.085f,-.060f),V(-.05f,.30f,1),V(0,-1,.25f),26,52,38,9,-8);return buildArm(V(-.07f,-.20f,-.17f),h,-1);}
  if(n=="skull"){Layer S("p_skull",.0026f);S.simplify=.25f;Fr H;H.o=V(0,.10f,0);S.loc=H;S.ell(H,V(0,.030f,-.020f),V(.072f,.074f,.092f),.02f);S.ell(H,V(0,-.030f,.040f),V(.046f,.050f,.040f),.03f);for(int q=-1;q<=1;q+=2){F s=q;S.cone(H.at(s*.060f,-.010f,.0f),H.at(s*.040f,-.018f,.062f),.0085f,.0110f,.012f);S.cone(H.at(s*.050f,.026f,.058f),H.at(s*.010f,.022f,.076f),.0095f,.0090f,.012f);S.cone(H.at(s*.054f,-.030f,-.01f),H.at(s*.046f,-.078f,.004f),.010f,.010f,.012f);S.cone(H.at(s*.046f,-.078f,.004f),H.at(s*.012f,-.092f,.066f),.0115f,.0125f,.010f);}
      for(int q=-1;q<=1;q+=2){F s=q;S.ell(H,V(s*.030f,.002f,.072f),V(.0200f,.0180f,.0260f),.006f).cut();S.ell(H.rot(0,0,s*-16),V(s*.0065f,-.030f,.082f),V(.0068f,.0135f,.0200f),.003f).cut();}S.box(H,V(0,-.071f,.078f),V(.030f,.0035f,.022f),.003f,.004f).cut();
      for(int i=-3;i<=3;i++){F a=i*.20f;V b=H.at(sinf(a)*.032f,-.058f,.038f+cosf(a)*.032f);S.cone(b,b-H.y*.012f,.0042f,.0034f,.002f);S.cone(b-H.y*.016f,b-H.y*.026f,.0034f,.0040f,.002f);}vector<Mesh> ms;vector<const Layer*> all={&S};ms.push_back(mesh(S));bakeAO(ms,all);return ms;}
#ifdef WOLF
  return makeWolf(n);
#endif
  exit(2); }
