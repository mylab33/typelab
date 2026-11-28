export const effects={
'Clean': 'return texture(uText,uv);',
'Wave': 'uv.y+=sin(uv.x*18.0-uTime*3.0)*uAmount*.05; return texture(uText,uv);',
'Glitch': 'float j=step(.8,fract(sin(floor(uv.y*45.)+floor(uTime*12.))*43758.5)); uv.x+=j*uAmount*.08; vec4 c=texture(uText,uv); return vec4(texture(uText,uv+vec2(.01*uAmount,0)).r,c.g,texture(uText,uv-vec2(.01*uAmount,0)).b,c.a);',
'Neon': 'vec4 c=texture(uText,uv); float a=0.; for(int i=0;i<8;i++){float t=float(i)*.7854; a+=texture(uText,uv+vec2(cos(t),sin(t))*.012*uAmount).a;} return vec4(mix(vec3(.2,.9,1.),c.rgb,c.a),max(c.a,a*.15));',
'Liquid Metal': 'uv.x+=sin(uv.y*24.+uTime*2.)*.025*uAmount; vec4 c=texture(uText,uv); float l=.5+.5*sin(uv.y*55.+sin(uv.x*12.)*3.+uTime); return vec4(mix(vec3(.1,.15,.22),vec3(.95),l),c.a);',
'Pulse': 'uv=(uv-.5)/(1.+sin(uTime*3.)*.15*uAmount)+.5;return texture(uText,uv);',
'Pixelate': 'float n=mix(300.,25.,uAmount);return texture(uText,floor(uv*n)/n);',
'Twist': 'vec2 p=uv-.5;float a=sin(uTime)*uAmount*length(p)*5.;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;return texture(uText,p+.5);',
'Disintegrate': 'vec2 cell=floor(uv*150.);float r=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);uv.y+=r*sin(uTime)*uAmount*.12;vec4 c=texture(uText,uv);c.a*=step(uAmount*.55,r);return c;'
};