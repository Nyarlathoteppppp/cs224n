"""Stable board geometry for the CS224N worked examples, in Manim scene units."""
from math import cos, sin, radians, sqrt, exp


TEAL = "#66dfd1"
AMBER = "#ffc477"
BLUE = "#8ab8ff"
WHITE = "#f0f2f5"
MUTED = "#a7b7c9"
PANEL = "#263647"


class Board:
    """A board retains named objects across steps. Coordinates refer to the center."""
    def __init__(self):
        self.items = {}

    def text(self, key, s, x, y, color=WHITE, size=28, width=5):
        self.items[key] = ("text", str(s), x, y, color, size, width)

    def box(self, key, s, x, y, color=BLUE, w=1.6, h=.68):
        self.items[key] = ("box", str(s), x, y, color, w, h)

    def arrow(self, key, a, b, color=TEAL):
        self.items[key] = ("arrow", a, b, color)

    def line(self, key, a, b, color=MUTED):
        self.items[key] = ("line", a, b, color)

    def dot(self, key, x, y, color=AMBER):
        self.items[key] = ("dot", x, y, color)

    def math(self, expression):
        self.items["equation"] = ("math", expression, 0, -1.96)

    def matrix(self, key, values, cx, cy, *, active=(), size=.76, color=TEAL):
        rows, cols = len(values), len(values[0])
        for r in range(rows):
            for c in range(cols):
                x, y = cx + (c-(cols-1)/2)*size, cy + ((rows-1)/2-r)*size
                self.box(f"{key}-{r}-{c}", values[r][c], x, y,
                         color if (r,c) in active else MUTED, size-.035, size-.035)

    def bars(self, key, values, names, x, y, *, scale=4, colors=(TEAL,AMBER)):
        for i,(v,lab) in enumerate(zip(values,names)):
            by=y-i*.83
            self.text(f"{key}-{i}-label",lab,x-.66,by,MUTED,24,1)
            self.items[f"{key}-{i}-rail"]=("bar",x,by,scale,.38,PANEL)
            if v>0:
                self.items[f"{key}-{i}-bar"]=("bar",x,by,v*scale,.38,colors[i%len(colors)])
            self.text(f"{key}-{i}-number",f"{v:.3f}".rstrip("0").rstrip("."),x+scale+.55,by,WHITE,24,.95)


def distribution(b,k):
    for i,(left,right) in enumerate([("withdraw cash before","online"),("mobile","handles payments"),("steep","on turns")]):
        y=1.35-i*.87
        b.box(f"c{i}","banking",0,y,AMBER if (k>i or i==0) else MUTED,2.2)
        if k>=i+1:
            b.text(f"l{i}",left,-3.38,y,TEAL if i<2 else BLUE,29,3.5)
            b.text(f"r{i}",right,3.45,y,TEAL if i<2 else BLUE,29,3.6)
            b.line(f"ll{i}",(-1.92,y),(-1.2,y));b.line(f"rr{i}",(1.2,y),(1.92,y))
    if k>0:

        for lane,cx in enumerate([-3.38,3.45]):
            b.text('count'+str(lane),[['cash +1','online +1'],['mobile +1','payments +1'],['steep +1','turns +1']][k-1][lane],cx,1.35-(k-1)*.87-.40,TEAL,17,1.65)
    if k==3:b.math(r'v_{\mathrm{banking}}\quad\longleftarrow\quad\{\text{cash},\ \text{mobile},\ \text{turns},\ldots\}')


def word_gradient(b,k):
    o=(-3.55,-.30);s=1.93
    def pt(x,y):return (o[0]+s*x,o[1]+s*y)
    for key,end in [('x',pt(1.25,0)),('y',pt(0,1.22))]:
        b.line(key,pt(0,-.67) if key=='y' else o,end,MUTED)
    for key,x,y in [('true',1,0),('other',0,1)]:
        xx,yy=pt(x,y);b.dot(key,xx,yy,AMBER if key=='true' else BLUE)
        b.text(key+'t',key,xx+.42,yy+.21,AMBER if key=='true' else BLUE,21,1.1)
    if k==3:
        b.arrow('v',o,pt(.5,-.5),BLUE);xx,yy=pt(.5,-.5);b.text('vname',"v'",xx+.31,yy-.07,BLUE,22,.5)
    else:
        b.dot('v0',*o,BLUE);b.text('vname','v',o[0]-.24,o[1]-.16,BLUE,22,.5)
    if k>=1:
        e=pt(.5,.5);b.dot("E",*e,TEAL);b.text("Et","E",e[0]-.25,e[1]+.27,TEAL,24,.45)
    if k>=2:b.arrow("diff",pt(.5,.5),pt(1,0),AMBER)
    p=.5 if k<3 else 1/(1+exp(-1))
    b.bars("p",[p,1-p],["true","other"],.8,.95,scale=3.55)
    b.math([r'v=(0,0),\quad s_1=s_2=0',r'E=0.5(1,0)+0.5(0,1)=(0.5,0.5)',r'-\nabla_v L=u_{\rm true}-E=(0.5,-0.5)',r'v_{\rm new}=(0.5,-0.5),\quad p_{\rm true}=1/(1+e^{-1})'][k])


def glove(b,k):
    labels=['solid','gas','water'];ice=[.4,.03,.2];steam=[.05,.3,.2]
    for j,head in enumerate(['probe','P(· | ice)','P(· | steam)','ice / steam']):
        b.text(f'h{j}',head,-4.35+j*2.85,1.69,MUTED,23,2.45)
    for i in range(max(1,k)):
        vals=[labels[i],ice[i],steam[i],['8','0.1','1'][i] if k>0 else '?']
        for j,v in enumerate(vals):
            b.box(f'{i}{j}',v,-4.35+j*2.85,.85-i*.8,AMBER if j==3 else BLUE,2.4,.64)
    b.math([r'P(\mathrm{probe}\mid\mathrm{word})',r'0.40/0.05=8',r'0.03/0.30=0.1',r'0.20/0.20=1'][k])


def outer(b,k):
    b.text('x','xᵀ',1.2,1.6,BLUE,25)
    for j,v in enumerate([2,'−1']):b.box(f'x{j}',v,.67+j*1.08,.98,BLUE,1,.59)
    if k:
        b.text('d','δ',-1.04,.06,AMBER,29)
        for i,v in enumerate([3,'−2']):b.box(f'd{i}',v,-.32,.24-i*.83,AMBER,.83,.7)
    for i,row in enumerate([[6,'−3'],['−4',2]]):
        for j,v in enumerate(row):
            show=k==3 or (k==2 and i==0)
            b.box(f'w{i}{j}',v if show else '·',.67+j*1.08,.24-i*.83,TEAL if show else MUTED,1,.7)
    b.math([r'z=Wx,\quad x=(2,-1)^\top',r'\delta=\nabla_zL=(3,-2)^\top',r'\partial L/\partial W_{11}=3\cdot2=6',r'\nabla_W L=\delta x^\top'][k])


def backprop(b,k):
    coords={'x':(-4.7,1.35),'y':(-4.7,.31),'z':(-4.7,-.73),'a':(-.8,1.1),'b':(-.8,-.44),'f':(3.65,.38)}
    edges=[('x','a'),('y','a'),('y','b'),('z','b'),('a','f'),('b','f')]
    for i,(u,v) in enumerate(edges):
        a,z=coords[u],coords[v];p=(a[0]+.76,a[1]);q=(z[0]-.85,z[1])
        rev=(k>0 and i>3) or (k>1 and i<4)
        b.arrow('e'+str(i),q if rev else p,p if rev else q,AMBER if rev else MUTED)
        if rev:b.text('g'+str(i),[2,2,3,0,2,3][i],(p[0]+q[0])/2+(.24 if i==1 else -.24),(p[1]+q[1])/2+(.24 if i%2==0 else -.24),AMBER,21,.55)
    for key,s in zip(coords,['x = 1','y = 2','z = 0','a = 3','b = 2','f = 6']):b.box(key,s,*coords[key],TEAL if key=='y' and k==3 else BLUE,1.49)
    b.math([r'a=x+y,\quad b=\max(y,z),\quad f=ab',r'\bar a=b=2,\qquad\bar b=a=3',r'\partial b/\partial y=1,\quad\partial b/\partial z=0',r'\nabla f=(2,\ 2+3,\ 0)=(2,5,0)'][k])


def chain(b,k):
    n=[0,1,3,7][k]
    for i in range(8):
        x=4.99-i*1.42
        b.box('h'+str(i),'h(t)' if i==0 else f't−{i}',x,.66,TEAL if i<=n else MUTED,1.04,.77)
        if i:
            b.arrow('a'+str(i),(x+.90,.66),(x+.56,.66),AMBER if i<=n else MUTED)
        if i<=n:
            b.text('p'+str(i),'1' if i==0 else f'1/{2**i}',x,-.09,AMBER,21,1.16)
    b.math(r'g_{t-'+str(n)+r'}=(0.5)^{'+str(n)+r'}\cdot 1='+str(round(.5**n,5)))


def lstm(b,k):
    b.box('old','c(t−1) = 2',-4.75,1.22,BLUE,1.9)
    b.box('g','g = −0.4',-4.75,-.67,BLUE,1.9)
    b.box('sum','+',1.5,.35,AMBER,1.05)
    if k>=1:
        b.arrow('a',(-3.71,1.22),(-2.72,1.22));b.box('f','× 0.8',-1.88,1.22,TEAL)
        b.arrow('fs',(-1,1.2),(.88,.48));b.text('v','1.6',-.12,1.36,TEAL)
    if k>=2:
        b.arrow('b',(-3.71,-.67),(-2.72,-.67));b.box('i','× 0.5',-1.88,-.67,TEAL)
        b.arrow('is',(-1,-.67),(.88,.2));b.text('w','−0.2',-.03,-.68,TEAL)
    if k==3:
        b.arrow('out',(2.09,.35),(3.24,.35),AMBER);b.box('c','c(t) = 1.4',4.43,.35,AMBER,2.15)
    b.math([r'c_t=f_t c_{t-1}+i_t g_t',r'0.8\times 2=1.6',r'0.5\times(-0.4)=-0.2',r'c_t=1.6-0.2=1.4'][k])


def seqattn(b,k):
    vals=[[.8,.2],[.1,.9]]
    for c,s in enumerate(['red · 1','boat · 3']):b.box('word'+str(c),s,-1.6+c*2,1.56,BLUE,1.76)
    for r,word in enumerate(['红','船']):
        y=.48-r*1.04;b.text('q'+str(r),word,-3.4,y,WHITE,28,.9)
        for c in range(2):
            visible=k>=r+1
            b.items[f'{r}{c}']=('heat',str(vals[r][c]) if visible else '·',-1.6+c*2,y,
                                  vals[r][c] if visible else 0.)
        if k>=r+1:
            b.arrow(f'a{r}',(1.54,y),(2.42,y));b.box(f'out{r}',[1.4,2.8][r],3.36,y,AMBER)
    b.math([r'h_1=1,\quad h_2=3',r'0.8(1)+0.2(3)=1.4',r'0.1(1)+0.9(3)=2.8',r'c_t=\sum_j\alpha_{tj}h_j,\qquad\sum_j\alpha_{tj}=1'][k])


def selfattn(b,k):
    a=exp(1/sqrt(2))/(1+exp(1/sqrt(2)))
    matrices=[[[1,0],[0,1]],[[.707,0],[0,.707]],[[f'{a:.2f}',f'{1-a:.2f}'],[f'{1-a:.2f}',f'{a:.2f}']]]
    for j in range(min(k+1,3)):
        x=-3.8+j*3.75
        b.text('t'+str(j),['Q = K','QKᵀ / √2','softmax'][j],x,1.45,WHITE,28,3.1)
        b.matrix('m'+str(j),matrices[j],x,.18,active=[(0,0),(1,1)],size=.99)
        if j:b.arrow('arr'+str(j),(x-2.58,.18),(x-1.18,.18),AMBER)
    b.math([r'V=(2,6)^\top',r'1/\sqrt2\approx 0.707',r'\alpha_{11}=e^{1/\sqrt2}/(e^{1/\sqrt2}+1)',r'\alpha V\approx(3.32,4.68)^\top'][k])


def block(b,k):
    labels=['token + pos','masked MHA','add + LN','FFN','add + LN']
    n=[1,2,3,5][k]
    for i,label in enumerate(labels):
        x=-5.1+i*2.55
        b.box(str(i),label,x,.24,TEAL if i<n else MUTED,2.05,.8)
        if i:b.arrow('a'+str(i),(x-1.48,.24),(x-1.08,.24),TEAL if i<n else MUTED)
    for first,last,active in [(0,2,k>=2),(2,4,k>=3)]:
        if not active:continue
        x=-5.1+first*2.55;z=-5.1+last*2.55;y=1.38 if first==0 else -.94
        b.line('r'+str(first),(x,.65 if y>0 else -.18),(x,y),AMBER)
        b.line('s'+str(first),(x,y),(z,y),AMBER);b.arrow('d'+str(first),(z,y),(z,.68 if y>0 else -.2),AMBER)
    if k==1:
        for j in range(3):
            b.box(f'mask{j}', ['✓ 1','✓ 2','× 3'][j],-3.65+j*.99,-.85,TEAL if j<2 else MUTED,.92,.48)
    b.math([r'H_0=E_{\rm token}+E_{\rm position}',r'\alpha_{ij}=0\quad(j>i)',r'H_1=\mathrm{LN}(H_0+\mathrm{MHA}(H_0))',r'H_2=\mathrm{LN}(H_1+\mathrm{FFN}(H_1))'][k])


def objectives(b,k):
    for i,s in enumerate(['I','like','tea']):
        x=-3+i*2
        label=(['I','like','?'] if k==1 else ['I','[MASK]','tea'] if k==2 else ['I','<X>',''] if k==3 else ['I','like','tea'])[i]
        if label:b.box(str(i),label,x,.72,TEAL if label not in ('?','[MASK]','<X>') else AMBER,1.78)
    if k:
        b.arrow('a',(2.05,.72),(3.12,.72),AMBER)
        b.box('prediction',['','tea','like','<X> like tea'][k],4.55,.72,AMBER,2.67)
    b.math([r'x=(x_1,x_2,x_3)',r'p(x_3\mid x_1,x_2)',r'p(x_2\mid x_1,\texttt{[MASK]},x_3)',r'p(\text{missing span}\mid\text{corrupted input})'][k])


def rlhf(b,k):
    b.box('prompt','prompt',-4.65,.4,BLUE,1.85)
    if k==0:
        for i,s in enumerate(['A','B']):
            y=1.05-i*1.35;b.arrow('fork'+s,(-3.6,.4),(-1.07,y));b.box(s,s,-.24,y,TEAL,1.45)
    else:
        b.box('sft','SFT',-2.07,.4,TEAL,1.85);b.arrow('join',(-3.66,.4),(-3.07,.4))
        b.box('ref','ref',.9,-.72,BLUE,1.7);b.arrow('refp',(-1.07,.31),(-.02,-.72),BLUE)
        if k>=2:
            b.box('rm','reward',.9,1.36,AMBER,1.85)
            b.text('pref','A ≻ B',-2.07,1.36,AMBER,26,1.7);b.arrow('pa',(-1.14,1.36),(-.08,1.36),AMBER)
        if k>=3:
            b.box('pol','policy',4.15,.38,TEAL,1.9)
            for j,y in enumerate([1.36,-.72]):b.arrow('run'+str(j),(1.9,y),(3.09,.46 if j==0 else .27),AMBER if not j else BLUE)
            b.arrow('init',(-1.06,.4),(3.09,.4),TEAL)
    b.math([r'y_A,y_B\sim\pi(\cdot\mid x)',r'\max\;\log\pi(y_{\rm demo}\mid x)',r'P(A\succ B)=\sigma(r_A-r_B)',r'\max_\pi\;\mathbb{E}_{y\sim\pi}[r(x,y)]-\beta\,D_{\rm KL}(\pi\Vert\pi_{\rm ref})'][k])


def dpo(b,k):
    headings=['answer','ref','policy','policy / ref']
    for j,h in enumerate(headings):
        x=-4.25+2.8*j;b.text('h'+str(j),h,x,1.5,MUTED,25,2.55)
    for i,vals in enumerate([['A ✓','0.25','0.50','2'],['B ×','0.25','0.125','0.5']]):
        for j,v in enumerate(vals):
            if j<2 or k:
                b.box(f'{i}{j}',v,-4.25+2.8*j,.58-.97*i,TEAL if i==0 else AMBER,2.35,.7)
    b.math([r'A\succ B,\quad\beta=1',r'\pi_A/\pi^{\rm ref}_A=2,\qquad \pi_B/\pi^{\rm ref}_B=0.5',r'\Delta r=(\log 2+C)-(\log(0.5)+C)=\log 4',r'\sigma(\log 4)=0.8,\qquad L=-\log 0.8\approx0.223'][k])


def lora(b,k):
    a=[1,0,-1,0];v=[1,2,0,-1]
    b.text('bw','W',-4.8,1.65,BLUE,29)
    b.matrix('w',[['·']*4 for _ in range(4)],-4.8,.22,size=.52)
    if k>=1:
        b.text('bt','B',-2.1,1.65,AMBER,27);b.matrix('B',[[x] for x in v],-2.1,.22,size=.54,active=[(i,0) for i in range(4)],color=AMBER)
        b.text('at','A',.2,1.65,TEAL,27);b.matrix('A',[a],.2,.22,size=.54,active=[(0,i) for i in range(4)])
    if k>=2:
        b.arrow('to',(1.56,.22),(2.35,.22));b.text('dt','BA',3.83,1.65,TEAL,27)
        b.matrix('delta',[[vi*ai for ai in a] for vi in v],3.83,.22,size=.54,active=[(i,j) for i in range(4) for j in range(4) if v[i]*a[j]])
    b.math([r'W\in\mathbb{R}^{4\times 4}\quad(\text{frozen})',r'A\in\mathbb R^{1\times4},\quad B\in\mathbb R^{4\times1}',r'\Delta W=BA,\quad \operatorname{rank}(BA)\le1,\quad 4+4=8',r'x=(2,0,1,0)^\top,\quad Ax=1,\quad (W+BA)x=Wx+B'][k])


def spec(b,k):
    for i,(lab,vals) in enumerate([('p',[.7,.3]),('q',[.4,.6])]):
        x=-5+i*6.2;b.text('title'+lab,lab,x+1.35,1.6,WHITE,30,2.35)
        b.bars(lab,vals,['A','B'],x,.9,scale=2.3)
    if k>=1:
        b.box('accepted','A  0.4',-2.84,-.92,TEAL,2.12);b.box('acceptedB','B  0.3',-.25,-.92,AMBER,2.12)
    if k>=2:b.box('residual','B  +0.3',2.37,-.92,AMBER,2.15)
    b.math([r'p=(0.7,0.3),\quad q=(0.4,0.6)',r'p_i\min(1,q_i/p_i)=\min(p_i,q_i)',r'(q-p)_+=(0,0.3)\quad\Rightarrow\quad p_{\rm residual}=(0,1)',r'(0.4,0.3)+(0,0.3)=(0.4,0.6)=q'][k])


def rope(b,k):
    ox,oy=-2.45,-.12;r=1.5
    b.items['circle']=('circle',ox,oy,r)
    b.line('x',(ox-r-.43,oy),(ox+r+.45,oy));b.line('y',(ox,oy-r-.02),(ox,oy+r+.4))
    angles=[(0,0),(30,90),(30,90),(60,120)][k]
    for i,(lab,angle) in enumerate(zip(['q','k'],angles)):
        angle=radians(angle);dx,dy=cos(angle),sin(angle)
        if k==0 and i==1:continue
        b.arrow('ray'+lab,(ox,oy),(ox+r*dx,oy+r*dy),TEAL if not i else AMBER)
        b.text('label'+lab,lab if k else 'q = k',ox+(r+.34)*dx+.1,oy+(r+.24)*dy+.15,TEAL if not i else AMBER,25,1.1)
    for i,num in enumerate(angles):
        b.box('deg'+str(i),f"{['q','k'][i]}   {num}°",2.75,1.16-i*.83,TEAL if not i else AMBER,2.4)
    if k>=2:
        b.items['angle']=('arc',ox,oy,.65,radians(angles[0]),radians(60))
        b.text('diff','Δ = 60°',2.75,-.51,WHITE,30,2.6)
    b.math([r'q=k=(1,0),\quad\omega=30^\circ',r'q_m=R_{m\omega}q,\qquad k_n=R_{n\omega}k',r'q_m^\top k_n=\cos(90^\circ-30^\circ)=0.5',r'\cos(120^\circ-60^\circ)=0.5'][k])


BUILDERS = {
    'distributional': distribution, 'w2v-observed-expected': word_gradient,
    'glove-ratio': glove, 'outer-product': outer, 'backprop-graph': backprop,
    'rnn-vanishing': chain, 'lstm-plus': lstm, 'seq2seq-attention': seqattn,
    'self-attention': selfattn, 'transformer-assemble': block,
    'three-pretrainings': objectives, 'rlhf-pipeline': rlhf, 'dpo-hidden-reward': dpo,
    'lora-lowrank': lora, 'spec-decoding': spec, 'rope-rotation': rope,
}
