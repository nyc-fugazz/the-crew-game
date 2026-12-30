import * as THREE from 'three';
// The shared timing ring: a fixed target circle and a shrinking one. Constant size on screen at any distance.
export class Ring {
  constructor(scene) {
    this.u = { p: { value: 0 }, col: { value: new THREE.Color() }, on: { value: 0 }, a: { value: 1 } };
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;uniform float p,on,a;uniform vec3 col;
        float ring(float r,float R,float w){float d=abs(r-R)-w;return 1.-smoothstep(0.,fwidth(r)*1.4,d);}
        void main(){float r=length(v);float T=.30;float S=mix(.97,T,p);
        float t=ring(r,T,.018+on*.02), t2=ring(r,T,.034+on*.02), s=ring(r,S,.013+p*.014), s2=ring(r,S,.030+p*.014);
        float g=exp(-abs(r-S)*22.)*.35*p + (r<T?on*.28:0.);
        vec3 c=mix(vec3(.02),vec3(1.),t); c=mix(c,col,s); float al=max(max(t2,s2)*.75,max(t,s)); c=mix(col,c,clamp(al*1.3,0.,1.)); gl_FragColor=vec4(c,clamp(max(al,g),0.,1.)*a);}` }));
    this.m.renderOrder = 50; this.m.frustumCulled = false; this.m.visible = false; scene.add(this.m);
  }
  show(pos, p, cam, { color = '#fff', on = false, a = 1, size = .23 } = {}) { this.m.visible = true; this.m.position.copy(pos); this.m.quaternion.copy(cam.quaternion); this.m.scale.setScalar(cam.position.distanceTo(pos) * size * Math.tan(cam.fov * Math.PI / 360) * 2 * Math.min(1, .62 + cam.aspect * .4)); this.u.p.value = Math.min(1.12, Math.max(0, p)); this.u.on.value = on ? 1 : 0; this.u.col.value.set(color); this.u.a.value = a; }
  hide() { this.m.visible = false; }
}
