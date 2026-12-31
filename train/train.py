# Entrena la red con las posiciones de "gen" y escribe cpp/net.h.  Uso: python3 train/train.py datos.txt
import sys, numpy as np
X, T, S = [], [], []
for line in open(sys.argv[1]):
    f, r = line.split('|'); sc, ev, res = map(int, r.split())
    x = np.zeros(768, np.float32); x[[int(i) for i in f.split()]] = 1
    X.append(x); S.append(ev); T.append(0.7/(1+10**(-sc/400)) + 0.3*(res+1)/2)
X, T, S = np.array(X), np.array(T, np.float32), np.array(S, np.float32)
rng = np.random.default_rng(1); cut = len(X)*9//10   # validación: las últimas partidas
P = [rng.normal(0, .05, (768, 16)).astype(np.float32), np.full(16, .3, np.float32), rng.normal(0, 8, 16).astype(np.float32)]
M = [np.zeros_like(p) for p in P]; V = [np.zeros_like(p) for p in P]; step = 0; K = np.log(10)/400
def forward(x, s):
    h = x @ P[0] + P[1]; a = np.clip(h, 0, 1); return h, a, 1/(1+np.exp(-K*(s + a @ P[2])))
def loss(i): return float(np.mean((forward(X[i], S[i])[2]-T[i])**2))
val = np.arange(cut, len(X)); best = loss(val); keep = None; print('sin red', best)
for epoch in range(30):
    order = rng.permutation(cut)
    for k in range(0, cut, 256):
        i = order[k:k+256]; x = X[i]; h, a, p = forward(x, S[i])
        d = 2*(p-T[i])*p*(1-p)*K/len(i); dh = np.outer(d, P[2])*((h > 0) & (h < 1))
        step += 1
        for n, (g, lr) in enumerate([(x.T @ dh + 2e-7*P[0], .002), (dh.sum(0), .002), (a.T @ d, .5)]):
            M[n] = .9*M[n]+.1*g; V[n] = .999*V[n]+.001*g*g
            P[n] -= lr*(M[n]/(1-.9**step))/(np.sqrt(V[n]/(1-.999**step))+1e-12)
    v = loss(val)
    if v < best: best, keep = v, [p.copy() for p in P]
print('con red', best)
W, B, O = keep if keep else [np.zeros((768, 16)), np.zeros(16), np.zeros(16)]
row = lambda v: '{' + ','.join(f'{x:.4f}f' for x in v) + '}'
open('cpp/net.h', 'w').write(f'// Red entrenada con {len(X)} posiciones de autopartidas\nstatic const float NW[768][16]={{{",".join(row(w) for w in W)}}};\nstatic const float NB[16]={row(B)},NO[16]={row(O)};\n')
