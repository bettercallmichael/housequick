import{PMREMGenerator as e,WebGLRenderer as t}from"./three.module-R68DIqgh.js";import{An as n,Co as r,Dr as i,Es as a,Gi as o,Gs as s,Io as c,Is as l,Ls as u,Mn as d,Nn as f,R as p,Rs as m,Ut as h,V as g,Yi as _,Z as v,Zr as y,ai as b,et as x,fn as S,fo as C,jr as w,ko as T,kt as E,mn as ee,oi as D,oo as O,pc as te,q as k,wo as A,xo as j}from"./three.core-BzjGPUsE.js";import{d as M,f as N,l as ne,n as P,r as F,u as I}from"./index-nsVdVDkT.js";var L=512,re=new m;function ie(e,t){let n=e.value;Object.defineProperty(e,"value",{get:()=>n,set:e=>{te(t),n=e}})}var R=class e extends y{constructor(){let t=e.SkyShader,n=new A({name:t.name,uniforms:a.clone(t.uniforms),vertexShader:t.vertexShader,fragmentShader:t.fragmentShader,side:1,depthWrite:!1});super(new p(1,1,1),n),ie(n.uniforms.turbidity,`Sky: "turbidity" has been deprecated. Multiply "mieCoefficient" by turbidity / 2 instead.`),this.isSky=!0,this._noiseTarget=new s(L,L,{type:d,format:O,depthBuffer:!1,generateMipmaps:!0,minFilter:w,magFilter:i,wrapS:C,wrapT:C});let r=new g;r.setAttribute(`position`,new S([-1,3,0,-1,-1,0,3,-1,0],3)),r.setAttribute(`uv`,new S([0,2,0,0,2,0],2)),this._noiseMesh=new y(r,new A({name:z.name,vertexShader:z.vertexShader,fragmentShader:z.fragmentShader,depthTest:!1,depthWrite:!1})),this._noiseMesh.frustumCulled=!1;let c=new o(-1,1,1,-1,0,1),l=this._noiseTarget,u=this._noiseMesh,f=!0;n.uniforms.noiseMap.value=l.texture,n.onBeforeRender=function(e,t,r){f===!0&&(f=!1,m(e,r)),e.getCurrentViewport(re),n.uniforms.pixelAngle.value=2/(r.projectionMatrix.elements[5]*re.w),n.uniforms.cameraDirection.value.setFromMatrixColumn(r.matrixWorld,2).negate()};function m(e,t){let n=e.getRenderTarget(),r=e.getActiveCubeFace(),i=e.getActiveMipmapLevel(),a=e.xr.enabled,o=e.shadowMap.autoUpdate;e.xr.enabled=!1,e.shadowMap.autoUpdate=!1,e.setRenderTarget(l),e.render(u,c),e.xr.enabled=a,e.shadowMap.autoUpdate=o,e.setRenderTarget(n,r,i);let s=t.viewport;s!==void 0&&e.state.viewport(s)}}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose(),this._noiseTarget.dispose(),this._noiseMesh.geometry.dispose(),this._noiseMesh.material.dispose()}},z={name:`SkyNoiseShader`,vertexShader:`
		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = vec4( position.xy, 0.0, 1.0 );

		}`,fragmentShader:`
		varying vec2 vUv;

		const float NOISE_CELLS = 32.0;

		// gradient at a lattice corner, wrapped so the texture tiles; sinless hash so every GPU produces the same clouds
		vec2 gradient( vec2 i ) {
			vec3 p = fract( mod( i, NOISE_CELLS ).xyx * vec3( 0.1031, 0.1030, 0.0973 ) );
			p += dot( p, p.yzx + 33.33 );
			return fract( ( p.xx + p.yz ) * p.zy ) * 2.0 - 1.0;
		}

		// 2D gradient noise: isotropic lobes like Perlin at value-noise cost
		float noise( vec2 p ) {
			vec2 i = floor( p );
			vec2 f = fract( p );
			vec2 u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 ); // quintic fade
			float a = dot( gradient( i ), f );
			float b = dot( gradient( i + vec2( 1.0, 0.0 ) ), f - vec2( 1.0, 0.0 ) );
			float c = dot( gradient( i + vec2( 0.0, 1.0 ) ), f - vec2( 0.0, 1.0 ) );
			float d = dot( gradient( i + vec2( 1.0, 1.0 ) ), f - vec2( 1.0, 1.0 ) );
			return mix( mix( a, b, u.x ), mix( c, d, u.x ), u.y ) * 1.6; // ~[-1,1]
		}

		void main() {

			gl_FragColor = vec4( noise( vUv * NOISE_CELLS ), 0.0, 0.0, 1.0 );

		}`};R.SkyShader={name:`SkyShader`,uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},mieDirectionalGSpread:{value:0},mieColor:{value:new x(.451084,.681483,1)},mieAlbedo:{value:new x(1,1,1)},absorptionScale:{value:1},absorptionColor:{value:new x(.3125,1,.04375)},sunPosition:{value:new u},sunSize:{value:1},cloudScale:{value:2e-4},cloudSpeed:{value:2e-5},cloudCoverage:{value:.4},cloudDensity:{value:.4},cloudElevation:{value:.5},showSunDisc:{value:1},time:{value:0},noiseMap:{value:null},pixelAngle:{value:.001},cameraDirection:{value:new u(0,0,-1)}},vertexShader:`
		uniform vec3 sunPosition;
		uniform float rayleigh;
		uniform float turbidity;
		uniform float mieCoefficient;
		uniform vec3 mieColor;
		uniform vec3 mieAlbedo;
		uniform float absorptionScale;
		uniform vec3 absorptionColor;

		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying vec3 vBetaMExt;
		varying vec3 vSunE;
		varying vec3 vSunFex;

		// constants for atmospheric scattering
		const float pi = 3.141592653589793238462643383279502884197169;

		// wavelength of used primaries, according to preetham
		const vec3 lambda = vec3( 680E-9, 550E-9, 450E-9 );
		// this pre-calculation replaces older TotalRayleigh(vec3 lambda) function:
		// (8.0 * pow(pi, 3.0) * pow(pow(n, 2.0) - 1.0, 2.0) * (6.0 + 3.0 * pn)) / (3.0 * N * pow(lambda, vec3(4.0)) * (6.0 - 7.0 * pn))
		const vec3 totalRayleigh = vec3( 5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5 );

		// mie stuff
		// K coefficient for the primaries
		const float v = 4.0;
		const vec3 K = vec3( 0.686, 0.678, 0.666 );
		// MieConst = pi * pow( ( 2.0 * pi ) / lambda, vec3( v - 2.0 ) ) * K
		const float MieConst = 4.0790479543861094E14;

		// earth shadow hack
		// cutoffAngle = pi / 1.95;
		const float cutoffAngle = 1.6110731556870734;
		const float steepness = 1.5;
		const float EE = 1000.0;
		const float ozoneExtinction = 0.016;

		float sunIntensity( float zenithAngleCos ) {
			zenithAngleCos = clamp( zenithAngleCos, -1.0, 1.0 );
			return EE * max( 0.0, 1.0 - exp( -( ( cutoffAngle - acos( zenithAngleCos ) ) / steepness ) ) );
		}

		float totalMie( float T ) {
			float c = ( 0.2 * T ) * 10E-18;
			return 0.434 * c * MieConst;
		}

		void main() {

			vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
			vWorldPosition = worldPosition.xyz;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

			#ifdef USE_REVERSED_DEPTH_BUFFER

				gl_Position.z = 0.0; // set z to camera.far

			#else

				gl_Position.z = gl_Position.w; // set z to camera.far

			#endif

			vSunDirection = normalize( sunPosition );

			// stratospheric ozone (Chappuis band) absorption along incoming sun path
			float sunCos = max( 0.0, vSunDirection.y );
			float sunOzoneAirMass = 1.0 / sqrt( sunCos * sunCos + 0.004 );
			vSunE = sunIntensity( vSunDirection.y ) * exp( -( absorptionScale * ozoneExtinction ) * absorptionColor * sunOzoneAirMass );

			float sunfade = 1.0 - clamp( 1.0 - exp( vSunDirection.y ), 0.0, 1.0 );

			float rayleighCoefficient = max( 0.0, rayleigh - ( 1.0 - sunfade ) );

			// extinction (absorption + out scattering)
			// rayleigh coefficients
			vBetaR = totalRayleigh * rayleighCoefficient;

			// mie coefficients, the aerosols scatter mieAlbedo of the light they extinguish
			vBetaMExt = totalMie( turbidity ) * mieCoefficient * mieColor;
			vBetaM = vBetaMExt * mieAlbedo;

			// sun-path transmittance through lower troposphere to cloud altitude (~2km)
			float sunCloudCos = max( 0.0, vSunDirection.y + 0.03 );
			float sunCloudAirMass = 2.0 / ( sunCloudCos + sqrt( sunCloudCos * sunCloudCos + 0.012 ) );
			vSunFex = exp( -( ( vBetaR * 4600.0 + vBetaMExt * 190.0 ) * sunCloudAirMass ) );

		}`,fragmentShader:`
		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying vec3 vBetaMExt;
		varying vec3 vSunE;
		varying vec3 vSunFex;

		uniform float mieDirectionalG;
		uniform float mieDirectionalGSpread;
		uniform float sunSize;
		uniform float cloudScale;
		uniform float cloudSpeed;
		uniform float cloudCoverage;
		uniform float cloudDensity;
		uniform float cloudElevation;
		uniform float showSunDisc;
		uniform float time;
		uniform sampler2D noiseMap;
		uniform float pixelAngle;
		uniform vec3 cameraDirection;

		const float NOISE_SIZE = ${L}.0;
		const float NOISE_CELLS = 32.0;
		const float OCTAVE_LEVEL = 1.0566; // log2( 2.08 ), the mipmap step between noise octaves

		// gradient noise baked into a tiling texture; level picks the mipmap that fits the pixel footprint
		float noise( vec2 p, float level ) {
			return textureLod( noiseMap, p / NOISE_CELLS, level ).r;
		}

		// Fast scalar value noise for low-frequency macro weather modulation
		float hash( vec2 i ) {
			vec3 p = fract( vec3( i.xyx ) * 0.1031 );
			p += dot( p, p.yzx + 33.33 );
			return fract( ( p.x + p.y ) * p.z );
		}

		float vnoise( vec2 p ) {
			vec2 i = floor( p );
			vec2 f = fract( p );
			vec2 u = f * f * ( 3.0 - 2.0 * f );
			return mix(
				mix( hash( i ), hash( i + vec2( 1.0, 0.0 ) ), u.x ),
				mix( hash( i + vec2( 0.0, 1.0 ) ), hash( i + vec2( 1.0, 1.0 ) ), u.x ),
				u.y
			) * 2.0 - 1.0;
		}

		// Advance one rotated FBM octave (3-4-5 Pythagorean rotation avoids grid alignment)
		vec2 nextOctave( vec2 p, float drift ) {
			return vec2( p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6 ) * 2.08 + drift;
		}

		// 2-octave turret field for directional sun self-shadowing
		float cloudShadow( vec2 uv, float drift, float level ) {
			vec2 p = uv * 600.0;
			float base = 0.58 * noise( p, level );
			p = nextOctave( p, drift );
			base += 0.32 * noise( p, level + OCTAVE_LEVEL );
			return base * 0.72 + 0.5;
		}

		// optical length at zenith for molecules
		const float rayleighZenithLength = 8.4E3;
		const float mieZenithLength = 1.25E3;
		// angular radius of the sun disc in radians
		const float sunAngularRadius = 0.009308389071322325;

		// 3.0 / ( 16.0 * pi )
		const float THREE_OVER_SIXTEENPI = 0.05968310365946075;
		// 1.0 / ( 4.0 * pi )
		const float ONE_OVER_FOURPI = 0.07957747154594767;

		float rayleighPhase( float cosTheta ) {
			return THREE_OVER_SIXTEENPI * ( 1.0 + cosTheta * cosTheta );
		}

		vec3 hgPhase( float cosTheta, vec3 g ) {
			vec3 g2 = g * g;
			vec3 invSqrt = inversesqrt( max( vec3( 1e-4 ), 1.0 - 2.0 * g * cosTheta + g2 ) );
			return ONE_OVER_FOURPI * ( 1.0 - g2 ) * ( invSqrt * invSqrt * invSqrt );
		}

		void main() {

			vec3 direction = normalize( vWorldPosition - cameraPosition );

			// optical length (rational Kasten-Young air mass fit, <0.06% error on [0, 1])
			float cosZenith = max( 0.0, direction.y );
			float inverse = 1.0 / ( cosZenith + 0.02739 / ( 1.0 + cosZenith * ( 18.6 + 26.0 * cosZenith ) ) );
			float sR = rayleighZenithLength * inverse;
			float sM = mieZenithLength * inverse;

			// combined extinction factor
			vec3 Fex = exp( -( vBetaR * sR + vBetaMExt * sM ) );

			// in scattering
			float cosTheta = dot( direction, vSunDirection );
			float horizonMask = smoothstep( -0.15, 0.0, direction.y );

			float rPhase = rayleighPhase( ( cosTheta * horizonMask ) * 0.5 + 0.5 );
			vec3 betaRTheta = vBetaR * rPhase;

			// shorter wavelengths can scatter more strongly forward
			vec3 g = clamp( mieDirectionalG + mieDirectionalGSpread * vec3( -1.0, 0.0, 1.0 ), -0.99, 0.99 );
			vec3 mPhase = hgPhase( cosTheta, g ) * smoothstep( -0.06, 0.0, direction.y );
			vec3 betaMTheta = vBetaM * mPhase;

			vec3 betaScatOverExt = ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaMExt );
			vec3 LinBase = max( vec3( 0.0 ), vSunE * betaScatOverExt * ( 1.0 - Fex ) );
			vec3 Lin = LinBase * sqrt( LinBase );
			float sunHorizon = clamp( 1.0 - vSunDirection.y, 0.0, 1.0 );
			float sunHorizon2 = sunHorizon * sunHorizon;
			Lin *= mix( vec3( 1.0 ), sqrt( max( vec3( 0.0 ), vSunE * betaScatOverExt * Fex ) ), sunHorizon2 * sunHorizon2 * sunHorizon );

			// nightsky
			vec3 L0 = vec3( 0.1 ) * Fex;

			// composition + solar disc with photospheric limb darkening: a linear law per channel
			// ( u ~ 0.54, 0.62, 0.73 ), normalized so the disc keeps its average color
			// small angles: 1 - cos( x ) = x * x / 2
			float sunRadius = sunAngularRadius * sunSize;
			float mu2 = clamp( 1.0 - 2.0 * ( 1.0 - cosTheta ) / ( sunRadius * sunRadius ), 0.0, 1.0 );
			float mu = sqrt( mu2 );
			vec3 sundisc = smoothstep( 0.0, 0.1, mu2 ) * ( vec3( 0.561, 0.479, 0.3568 ) + vec3( 0.6585, 0.7815, 0.9648 ) * mu ) * showSunDisc * smoothstep( -0.002, 0.002, direction.y );
			vec3 sundiscColor = ( 760.0 * sundisc ) * min( vSunE * Fex, 80.0 );

			vec3 skyInscatter = Lin * 0.04 + vec3( 0.0, 0.0003, 0.00075 );
			vec3 texColor = skyInscatter + L0 * 0.04 + sundiscColor;

			// Volumetric Cloud Slab
			if ( direction.y > 0.0 && cloudCoverage > 0.0 ) {

				// Intersect view ray with base and top of a curved planetary cloud slab
				float elevation = mix( 1.0, 0.1, cloudElevation );
				float slabThickness = 0.26 * mix( 0.45, 1.0, smoothstep( 0.02, 0.20, direction.y ) );
				float shellBase = 2.0 / ( sqrt( direction.y * direction.y + 0.015 ) + direction.y );
				float shellTop = 2.0 * ( 1.0 + slabThickness ) / ( sqrt( direction.y * direction.y + 0.015 * ( 1.0 + slabThickness ) ) + direction.y );

				vec2 driftUV = vec2( time * cloudSpeed );
				vec2 uvBase = direction.xz * ( shellBase / elevation ) * cloudScale + driftUV;
				vec2 uvTop = direction.xz * ( shellTop / elevation ) * cloudScale + driftUV + vec2( 0.75, 0.3 ) * cloudScale;

				// mipmap level of the cloud noise, from the footprint of one pixel on the cloud layer:
				// the larger of the tangential and radial rates at which the shell coordinates change with view angle
				float shell = sqrt( direction.y * direction.y + 0.015 );
				float tangentialRate = 0.5 * shellBase;
				float radialRate = direction.y * tangentialRate + ( 1.0 - direction.y * direction.y ) * tangentialRate * tangentialRate * ( 1.0 + direction.y / shell );
				float footprint = pixelAngle * max( dot( direction, cameraDirection ), 0.05 ) * max( tangentialRate, radialRate );
				float noiseLevel = log2( footprint * cloudScale * ( 1200.0 * NOISE_SIZE / NOISE_CELLS ) / elevation + 1e-8 );

				float evolve = time * cloudSpeed * 200.0;
				float covEnv = cloudCoverage * ( 1.0 - cloudCoverage );
				float minThreshold = 1.0 - min( 1.0, cloudCoverage + covEnv * 0.75 );

				// Evaluate 2-octave macro field at slab base first to reject clear sky in 2 noise calls
				vec2 pBase = uvBase * 600.0;
				float macroBase = 0.55 * noise( pBase, noiseLevel );
				pBase = nextOctave( pBase, evolve );
				macroBase = ( macroBase + 0.275 * noise( pBase, noiseLevel + OCTAVE_LEVEL ) ) * 0.72 + 0.5;

				if ( macroBase + 0.34 > minThreshold ) {

					// Subtle large-scale weather modulation for natural cloud banks and storm breaks
					float weather = covEnv > 0.005 ? vnoise( ( uvBase + uvTop ) * 75.0 + vec2( 2.1, 1.3 ) ) : 0.0;
					float localCov = clamp( cloudCoverage + weather * covEnv * 0.65, 0.0, 1.0 );
					float threshold = 1.0 - localCov;

					if ( localCov > 0.005 && macroBase + 0.34 > threshold ) {

						vec2 pTop = uvTop * 600.0;
						float macroTop = 0.55 * noise( pTop, noiseLevel );
						pTop = nextOctave( pTop, evolve );
						macroTop = ( macroTop + 0.275 * noise( pTop, noiseLevel + OCTAVE_LEVEL ) ) * 0.72 + 0.5;

						if ( max( macroBase, macroTop ) + 0.24 > threshold ) {

							// Estimate smooth front-surface hit height to sample turret & billow detail once in 3D
							float baseHit = smoothstep( threshold - 0.12, threshold + 0.18, macroBase );
							float slopeDiff = macroTop - macroBase;
							float hPeak = clamp( 0.5 + 0.45 * slopeDiff / ( abs( slopeDiff ) + 0.12 ), 0.15, 0.82 );
							float hProbe = mix( hPeak, 0.18, baseHit * 0.80 );

							vec2 pHit = nextOctave( mix( pBase, pTop, hProbe ), evolve );
							float n3 = noise( pHit, noiseLevel + 2.0 * OCTAVE_LEVEL );
							pHit = nextOctave( pHit, evolve );
							float n4 = noise( pHit, noiseLevel + 3.0 * OCTAVE_LEVEL );

							// Feathery fractal wisps at fringes, transitioning to cauliflower billows on cumulus bodies
							float detailFade = smoothstep( 0.025, 0.24, direction.y );
							float micro = 0.0;
							float midMax = max( macroBase, macroTop ) + 0.12 * n3 + 0.06 * n4 * detailFade;

							if ( detailFade > 0.01 && midMax + 0.10 > threshold ) {

								pHit = nextOctave( pHit, evolve );
								float n5 = noise( pHit, noiseLevel + 4.0 * OCTAVE_LEVEL );
								vec2 ep = vec2( pHit.x * 0.8 + pHit.y * 0.6, pHit.y * 0.8 - pHit.x * 0.6 ) * 2.15 - evolve * 0.7;
								float n6 = noise( ep, noiseLevel + 4.0 * OCTAVE_LEVEL + 1.1043 ); // ep is scaled by 2.15, log2( 2.15 ) = 1.1043

								float wispy = 0.65 * n5 + 0.35 * n6;
								float billow = ( 0.66 * abs( n5 ) + 0.34 * abs( n6 ) - 0.46 ) * 1.45;
								float bodyMask = smoothstep( threshold - 0.01, threshold + 0.15, midMax );
								micro = mix( wispy * 0.09, billow * 0.16, bodyMask );

							}

							float sculpt = 0.12 * n3 + ( 0.06 * n4 + micro ) * detailFade;
							float fieldBase = clamp( macroBase + sculpt * mix( 0.90, 0.60, clamp( macroBase, 0.0, 1.0 ) ), 0.0, 1.0 );
							float fieldTop = clamp( macroTop + sculpt * mix( 1.20, 0.80, clamp( macroTop, 0.0, 1.0 ) ), 0.0, 1.0 );

							if ( max( fieldBase, fieldTop ) > threshold ) {

								float depthNorm = max( 0.18, 0.88 - threshold * 0.88 );
								float pathStretch = 1.0 / max( direction.y, 0.28 );
								float stepSigma = cloudDensity * ( 22.0 / 4.0 ) * mix( 1.0, pathStretch, 0.55 );

								float vis = 1.0;
								float densitySum = 0.0;
								float accumH = 0.0;
								float accumTower = 0.0;
								float accumField = 0.0;

								// Branchless 4-step slab integration (zero noise, sqrt, or exp inside loop)
								for ( int i = 0; i < 4; i ++ ) {

									float h = ( float( i ) + 0.5 ) * 0.25;
									float colNoise = mix( fieldBase, fieldTop, h );
									float colClamped = clamp( ( colNoise - threshold ) / depthNorm, 0.0, 1.0 );
									float towerHeight = ( 2.25 * colClamped ) / ( 1.0 + 1.25 * colClamped );

									float baseShape = smoothstep( 0.0, 0.13, h );
									float crownCap = smoothstep( 0.0, 0.32, towerHeight - h + 0.07 );
									float localDensity = colClamped * ( 0.45 + 0.75 * baseShape ) * crownCap;

									float x = localDensity * stepSigma;
									float stepTrans = 1.0 / ( 1.0 + x + 0.5 * x * x );
									float w = vis * ( 1.0 - stepTrans );
									accumH += w * h;
									accumTower += w * towerHeight;
									accumField += w * colNoise;
									vis *= stepTrans;
									densitySum += localDensity;

								}

								float horizonFade = smoothstep( 0.0, 0.015 + 0.03 * cloudElevation, direction.y );
								float alpha = ( 1.0 - exp( -densitySum * stepSigma ) ) * horizonFade;

								if ( alpha > 0.001 ) {

									float invW = 1.0 / max( 1.0 - vis, 1e-4 );
									float hEff = accumH * invW;
									float towerEff = accumTower * invW;
									float fieldEff = accumField * invW;

									// Project from 3D scattering point toward the sun for turret & belly self-shadowing
									vec2 uvHit = mix( uvBase, uvTop, hEff );
									float sunDist = mix( 0.95, 0.50, max( 0.0, vSunDirection.y ) ) * ( 1.15 - 0.50 * hEff );
									vec2 sunStep = vSunDirection.xz * ( ( sunDist / elevation ) * cloudScale );
									float sunRaw = cloudShadow( uvHit + sunStep, evolve, noiseLevel );
									float sunColDepth = clamp( ( sunRaw - threshold ) / depthNorm, 0.0, 1.0 );
									float sunTower = ( 2.25 * sunColDepth ) / ( 1.0 + 1.25 * sunColDepth );

									float sunRise = max( 0.0, vSunDirection.y ) * 0.26;
									float shadow3D = max( 0.0, sunTower - ( hEff + sunRise ) );
									float slopeShadow = max( 0.0, sunRaw - fieldEff );
									float overheadDepth = max( 0.0, towerEff - hEff );
									float densityExt = cloudDensity * ( 0.70 + 1.30 * cloudDensity );
									float tau = densityExt * ( shadow3D * 3.8 + slopeShadow * 6.0 + overheadDepth * mix( 0.8, 3.0, max( 0.0, vSunDirection.y ) ) + sunColDepth * 0.8 );

									// Dual-lobe Henyey-Greenstein phase + Beer-powder multiple scattering
									float fwdInv = inversesqrt( 1.5184 - 1.44 * cosTheta );
									float hgFwd = min( 0.4816 * fwdInv * fwdInv * fwdInv, 4.5 );
									float backInv = inversesqrt( 1.0625 + 0.5 * cosTheta );
									float hgBack = 0.9375 * backInv * backInv * backInv;
									float phase = mix( hgBack, hgFwd, 0.6 );

									float optDepth = densitySum * stepSigma;
									float powder = mix( 1.0 - 0.36 * exp( -optDepth * 1.3 ), 1.0, max( 0.0, cosTheta ) );
									// direct sunlight fades exponentially with depth; multiply scattered sunlight
									// fades with the slower two-stream law, which keeps thick clouds gray
									float scatter = exp( -tau ) * phase * powder
										+ 0.48 / ( 1.0 + 0.32 * tau ) * mix( 1.0, min( phase, 1.3 ), 0.28 );

									// Attenuate overhead sky ambient through column above hEff to shade flat cloud bases
									float dayFactor = max( smoothstep( -0.1, 0.02, vSunDirection.y ), 0.03 );
									vec3 sunColor = vSunE * vSunFex * mix( 0.011, 0.028, smoothstep( 0.0, 0.5, vSunDirection.y ) );
									vec3 ambientScat = ( vBetaR * ( THREE_OVER_SIXTEENPI * 1.5 ) + vBetaM * ONE_OVER_FOURPI ) / ( vBetaR + vBetaMExt );
									vec3 ambientBase = max( vec3( 0.0 ), vSunE * ambientScat * ( 1.0 - Fex ) );
									vec3 skyAmbientTop = ambientBase * sqrt( ambientBase ) * 0.04 + vec3( 0.0, 0.0003, 0.00075 );

									float baseAlbedo = mix( 0.42, 0.20, cloudDensity );
									float skyAccess = exp( -overheadDepth * ( 0.65 + 1.65 * cloudDensity ) );
									float heightBounce = baseAlbedo + ( 1.08 - baseAlbedo ) * skyAccess * mix( 0.72, 1.0, hEff );
									vec3 cloudColor = ( skyAmbientTop * heightBounce + sunColor * scatter ) * dayFactor;

									// Composite through sub-cloud airlight while occluding solar disc and nightsky behind clouds
									float airFraction = mix( 0.35, 0.08, cloudElevation );
									float cloudOpticalDepth = dot( vBetaR * sR * airFraction + vBetaMExt * sM * min( 1.0, airFraction * 2.5 ), vec3( 0.2126, 0.7152, 0.0722 ) );
									float cloudTransmittance = exp( -cloudOpticalDepth );
									vec3 aerialCloud = mix( skyInscatter, cloudColor, cloudTransmittance );
									texColor = mix( texColor, aerialCloud, alpha );

								}

							}

						}

					}

				}

			}

			gl_FragColor = vec4( texColor, 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};function ae(e){let t=e;return()=>{t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}var B=new Map,V=(e,t)=>`#${new x(e).multiplyScalar(t).getHexString()}`;function H(e,t,n,r,i){let a=B.get(e);if(a)return a;let o=(e,n,r)=>{let i=document.createElement(`canvas`);i.width=i.height=512;let a=i.getContext(`2d`);a.fillStyle=e,a.fillRect(0,0,512,512),n(a,512,ae(7));let o=new k(i);return o.wrapS=o.wrapT=C,o.repeat.set(1/t,1/t),o.anisotropy=8,r&&(o.colorSpace=j),o},s={map:o(n,r,!0),bump:o(`#808080`,i,!1)};return B.set(e,s),s}var U=(e,t,n,r,i,a,o)=>{let s=t/r,c=t/i,l=Math.max(2,c*.14);e.fillStyle=a,e.fillRect(0,0,t,t);for(let t=0;t<i;t++)for(let i=-1;i<r;i++){e.fillStyle=o(n());let a=t%2?s/2:0;e.fillRect(i*s+a+l/2,t*c+l/2,s-l,c-l),i===-1&&a&&e.fillRect((r-1)*s+a+l/2,t*c+l/2,s-l,c-l)}},W=(e,t,n,r,i)=>{for(let a=0;a<r;a++){let r=n()>.5?255:0;e.fillStyle=`rgba(${r},${r},${r},${n()*i})`,e.fillRect(n()*t,n()*t,1+n()*2,1+n()*2)}};function G(e,t){switch(e){case`brick`:case`clinker`:{let n=e===`clinker`;return H(`${e}${t}`,1.04,t,(e,r,i)=>{U(e,r,i,4,14,n?`#6d6660`:`#d6cdbf`,e=>V(t,(n?.62:.82)+e*(n?.7:.34))),W(e,r,i,5e3,.12)},(e,t,n)=>U(e,t,n,4,14,`#303030`,()=>`#b0b0b0`))}case`stone`:return H(`stone${t}`,1.8,t,(e,n,r)=>{e.fillStyle=V(t,.6),e.fillRect(0,0,n,n);let i=0;for(let a of[70,52,84,60,76,58,112]){let o=0;for(;o<n;){let s=Math.min(n-o,60+r()*130);e.fillStyle=V(t,.78+r()*.42),e.fillRect(o+2,i+2,s-4,a-4),o+=s}i+=a}W(e,n,r,9e3,.16)},(e,t,n)=>{e.fillStyle=`#404040`,e.fillRect(0,0,t,t);let r=0;for(let i of[70,52,84,60,76,58,112]){let a=0;for(;a<t;){let o=Math.min(t-a,60+n()*130),s=Math.round(120+n()*90);n(),e.fillStyle=`rgb(${s},${s},${s})`,e.fillRect(a+3,r+3,o-6,i-6),a+=o}r+=i}});case`wood`:case`burnt`:case`siding`:{let n=e===`siding`?6:8,r=512/n;return H(`${e}${t}`,e===`siding`?1.2:1.16,t,(i,a,o)=>{for(let s=0;s<n;s++){if(i.fillStyle=V(t,e===`siding`?.99+o()*.03:.82+o()*.34),i.fillRect(0,s*r,a,r),e!==`siding`)for(let e=0;e<26;e++){i.strokeStyle=`rgba(0,0,0,${.03+o()*.09})`;let e=s*r+o()*r;i.beginPath(),i.moveTo(0,e),i.bezierCurveTo(a*.3,e+o()*5-2.5,a*.6,e+o()*5-2.5,a,e),i.stroke()}i.fillStyle=`rgba(0,0,0,.42)`,i.fillRect(0,s*r+r-4,a,4),i.fillStyle=`rgba(255,255,255,.14)`,i.fillRect(0,s*r,a,2)}},(e,t)=>{for(let i=0;i<n;i++){let n=e.createLinearGradient(0,i*r,0,i*r+r);n.addColorStop(0,`#707070`),n.addColorStop(.9,`#c0c0c0`),n.addColorStop(.92,`#101010`),n.addColorStop(1,`#101010`),e.fillStyle=n,e.fillRect(0,i*r,t,r)}})}default:return H(`plaster${t}`,2.4,t,(e,t,n)=>W(e,t,n,24e3,.05),(e,t,n)=>W(e,t,n,24e3,.5))}}function oe(e,t){if(e===`seam`)return H(`seam${t}`,2.2,t,(e,t)=>{for(let n=0;n<4;n++){let r=n*t/4;e.fillStyle=`rgba(0,0,0,.35)`,e.fillRect(r+7,0,5,t),e.fillStyle=`rgba(255,255,255,.28)`,e.fillRect(r,0,7,t)}},(e,t)=>{for(let n=0;n<4;n++)e.fillStyle=`#ffffff`,e.fillRect(n*t/4,0,9,t)});if(e===`membrane`)return H(`membrane${t}`,3,t,(e,t,n)=>W(e,t,n,12e3,.08),(e,t,n)=>W(e,t,n,8e3,.3));let n=e===`shingle`?12:6;return H(`${e}${t}`,e===`shingle`?1.8:2.1,t,(r,i,a)=>{let o=i/6,s=i/n;for(let i=0;i<n;i++)for(let n=-1;n<=6;n++){r.fillStyle=V(t,e===`shingle`?.75+((n+7)*7+i*13)%10/18:.94+a()*.1);let c=e===`shingle`&&i%2?o/2:0;if(r.fillRect(n*o+c,i*s,o,s),e!==`shingle`){let e=r.createLinearGradient(n*o,0,n*o+o,0);e.addColorStop(0,`rgba(0,0,0,.42)`),e.addColorStop(.45,`rgba(255,255,255,.2)`),e.addColorStop(1,`rgba(0,0,0,.42)`),r.fillStyle=e,r.fillRect(n*o,i*s,o,s)}r.fillStyle=`rgba(0,0,0,.4)`,r.fillRect(n*o+c,i*s+s-5,o,5)}},(e,t)=>{let r=t/6,i=t/n;for(let t=0;t<n;t++)for(let n=0;n<6;n++){let a=e.createLinearGradient(0,t*i,0,t*i+i);a.addColorStop(0,`#404040`),a.addColorStop(.94,`#d0d0d0`),a.addColorStop(1,`#202020`),e.fillStyle=a,e.fillRect(n*r,t*i,r,i)}})}var K=()=>H(`deck`,1.2,`#a97c50`,(e,t,n)=>{for(let r=0;r<8;r++)e.fillStyle=V(`#a97c50`,.85+n()*.3),e.fillRect(0,r*64,t,60),e.fillStyle=`#3a2a1c`,e.fillRect(0,r*64+60,t,4)},(e,t)=>{for(let n=0;n<8;n++)e.fillStyle=`#c0c0c0`,e.fillRect(0,n*64,t,60),e.fillStyle=`#101010`,e.fillRect(0,n*64+60,t,4)}),se=()=>H(`grass`,7,`#6b8f45`,(e,t,n)=>{for(let r=0;r<26e3;r++){let r=n();e.strokeStyle=`rgba(${60+r*70},${95+r*75},${35+r*30},.55)`;let i=n()*t,a=n()*t;e.beginPath(),e.moveTo(i,a),e.lineTo(i+n()*4-2,a-2-n()*5),e.stroke()}},(e,t,n)=>W(e,t,n,2e4,.8)),q=()=>H(`paving`,1.6,`#a9a49b`,(e,t,n)=>{U(e,t,n,4,8,`#7f7a72`,e=>V(`#b3ada3`,.85+e*.25)),W(e,t,n,5e3,.12)},(e,t,n)=>U(e,t,n,4,8,`#303030`,()=>`#a8a8a8`)),J=e=>new u(e[0]/1e3,e[2]/1e3,-e[1]/1e3);function ce(e){let t=new u;return e.forEach((n,r)=>{let i=e[(r+1)%e.length];t.x+=(n.y-i.y)*(n.z+i.z),t.y+=(n.z-i.z)*(n.x+i.x),t.z+=(n.x-i.x)*(n.y+i.y)}),t.normalize()}function Y(e,t){let n=[],r=[],i=[],a=new u(0,1,0);for(let t of e){let e=t.pts.map(J),o=ce(e),s=Math.abs(o.y)>.999?new u(1,0,0):new u().crossVectors(a,o).normalize(),c=new u().crossVectors(o,s),d=e=>new l(e.dot(s),e.dot(c)),f=t.holes.map(e=>e.map(J)),p=e.map(d),m=f.map(e=>e.map(d));T.isClockWise(p)&&(p.reverse(),e.reverse()),m.forEach((e,t)=>{T.isClockWise(e)||(e.reverse(),f[t].reverse())});let h=[...e,...f.flat()],g=[...p,...m.flat()];for(let e of T.triangulateShape(p,m))for(let t of e){let e=h[t];n.push(e.x,e.y,e.z),r.push(o.x,o.y,o.z),i.push(g[t].x,g[t].y)}}let o=new g;o.setAttribute(`position`,new S(n,3)),o.setAttribute(`normal`,new S(r,3)),o.setAttribute(`uv`,new S(i,2));let s=new y(o,t);return s.castShadow=s.receiveShadow=!0,s}var X=e=>new D(e);function le(e,t,n){let r=e.spec,i=P(e,n),a=(e,t,n,r=0)=>X({map:e.map,bumpMap:e.bump,bumpScale:t,roughness:n,metalness:r});switch(t){case`wall`:return a(G(r.finish,r.wallColor),r.finish===`plaster`?.4:2.2,.9);case`accent`:return a(G(r.accent,r.accentColor),r.accent===`plaster`?.4:2.2,.85);case`roof`:return a(oe(r.covering,r.roofColor),3,r.covering===`seam`?.45:.82,r.covering===`seam`?.35:0);case`glass`:return new b({color:`#3f5561`,roughness:.04,metalness:.55,envMapIntensity:1.9,side:2});case`deck`:return a(K(),2,.85);case`chimney`:return a(G(`clinker`,`#8d6a5a`),2,.9);case`plinth`:return a(G(`stone`,`#8f8d88`),2,.95);default:return X({color:i,roughness:t===`frame`||t===`door`?.45:.75,side:2})}}function ue(e){let t=new n;for(let[n,r]of Map.groupBy(N(e),e=>e.mat))t.add(Y(r,le(e,n,r[0])));return t}var de={bath:`#a9bfc8`,wc:`#a9bfc8`,ensuite:`#a9bfc8`,sauna:`#b48a5c`,laundry:`#b7c0c2`,boiler:`#a5a5a3`,garage:`#9c9d9e`,hall:`#b5aca0`,corridor:`#c3a37c`,stair:`#c3a37c`};function et(e,t,r,i){let a=new n,o=[],s=i?new D({color:`#c9d3da`,transparent:!0,opacity:.2,depthWrite:!1}):X({color:`#f1eee8`,roughness:.95}),c=X({color:`#3f444a`,roughness:1});for(let e of t.walls){let n=t.openings.filter(t=>t.wallId===e.id);for(let i of F(e,n))o.push(...M(i,t.z,t.z+r,`wall`,`fascia`));for(let i of n){let n=e.dir===`x`?{...e.rect,x0:i.from,x1:i.to}:{...e.rect,y0:i.from,y1:i.to};if(i.sillMm>0&&o.push(...M(n,t.z,t.z+Math.min(r,i.sillMm),`wall`,i.sillMm>=r?`fascia`:`wall`)),i.sillMm+i.heightMm<r&&o.push(...M(n,t.z+i.sillMm+i.heightMm,t.z+r,`wall`,`fascia`)),i.kind===`window`||i.kind===`patio`){let a=e.dir===`x`?{...n,y0:(n.y0+n.y1)/2-20,y1:(n.y0+n.y1)/2+20}:{...n,x0:(n.x0+n.x1)/2-20,x1:(n.x0+n.x1)/2+20};i.sillMm<r&&o.push(...M(a,t.z+i.sillMm,t.z+Math.min(r,i.sillMm+i.heightMm),`glass`))}}}a.add(Y(o.filter(e=>e.mat===`wall`),s),Y(o.filter(e=>e.mat===`fascia`),i?s:c));let l=o.filter(e=>e.mat===`glass`);if(l.length){let e=Y(l,new D({color:`#9fc3d6`,transparent:!0,opacity:.35,roughness:.1}));e.castShadow=!1,a.add(e)}for(let e of t.rooms){let n=de[e.kind]??`#c79f70`,r=!de[e.kind],o=Y(M(e.rect,t.z-60,t.z,`wall`).slice(-1),X(i?{color:n,transparent:!0,opacity:.16,depthWrite:!1}:r?{map:G(`wood`,n).map,roughness:.6}:{color:n,roughness:.85}));o.castShadow=!1,a.add(o)}if(i)return a;for(let n of[e.main,t.index===0||t.walls.some(e=>e.id.endsWith(`-BF`))?e.bump:null,t.index===0?e.garage:null])n&&a.add(Y(M(n,t.z-200,t.z-8,`wall`),X({color:`#b9ada0`,roughness:.9})));e.terrace&&t.index===0&&a.add(Y(M(e.terrace,-e.plinthMm,-30,`deck`),X({map:K().map,roughness:.8})));let u=(e,n,r,i)=>a.add(Y(M(e,t.z+n,t.z+r,`wall`),X({color:i,roughness:.8})));for(let e of t.items){let t=e.rect,n=e.back===`E`;switch(e.kind){case`bed`:u(t,0,300,`#8d6b4c`),u({x0:t.x0+40,x1:t.x1-40,y0:t.y0+40,y1:t.y1-40},300,520,`#f4f1ea`),u(n?{...t,x0:t.x0+30,x1:t.x1-700,y0:t.y0+20,y1:t.y1-20}:{...t,x0:t.x0+700,x1:t.x1-30,y0:t.y0+20,y1:t.y1-20},520,580,`#7f98a3`),u(n?{...t,x0:t.x1-60}:{...t,x1:t.x0+60},0,1e3,`#8d6b4c`);break;case`sofa`:u(t,80,430,`#6f7f86`),u(n?{...t,x0:t.x1-220}:{...t,x1:t.x0+220},430,820,`#64747b`);break;case`table`:u(t,710,750,`#8a5f3b`),u({x0:t.x0+650,x1:t.x1-650,y0:t.y0+300,y1:t.y1-300},0,710,`#4a4039`);break;case`kitchen`:u(t,0,860,`#e8e3d8`),u(t,860,900,`#5a5048`);break;case`fridge`:u(t,0,1100,`#d3d6d8`);break;case`car`:u({...t,x0:t.x0+40,x1:t.x1-40},250,850,`#98423a`),u({x0:t.x0+160,x1:t.x1-160,y0:t.y0+1100,y1:t.y1-900},850,1100,`#38434a`);break;case`stair`:{let e=(t.x0+t.x1)/2,n=Math.max(t.y0+100,t.y1-1e3-2430),i=(t.y1-1e3-n)/9,a=3100/18;for(let o=0;o<9;o++)u({x0:t.x0,x1:e-40,y0:n+o*i,y1:n+(o+1)*i},0,Math.min(r,a*(o+1)),`#b98f63`);u({x0:t.x0,x1:t.x1,y0:t.y1-1e3,y1:t.y1},0,Math.min(r,a*9),`#b98f63`);break}case`toilet`:u(t,0,420,`#fafafa`);break;case`basin`:u(t,650,850,`#fafafa`);break;case`bath`:u(t,0,560,`#fafafa`);break;case`shower`:u(t,0,90,`#dfe7ea`);break;default:u(t,e.kind===`boiler`?900:0,Math.min(r,e.kind===`boiler`?1600:e.kind===`tank`?1300:850),`#c5c9cc`)}}return a}function tt(e,t){let r=new n,i=I(e),a=new E(1,1,1,10),o=new c(1,12,8),s=Object.fromEntries(Object.entries(ne).map(([e,t])=>[e,X({color:t,roughness:.5,emissive:t,emissiveIntensity:.25})])),l={cold:-60,hot:-60,sewer:-190,heat:-100,power:2500,vent:2620},d={cold:.028,hot:.028,sewer:.055,heat:.024,power:.02,vent:.07},f=(e,t,n)=>{let i=e.distanceTo(t);if(i<.01)return;let o=new y(a,s[n]);o.scale.set(d[n],i,d[n]),o.position.copy(e).add(t).multiplyScalar(.5),o.quaternion.setFromUnitVectors(new u(0,1,0),t.clone().sub(e).normalize()),r.add(o)},p=(e,t,n)=>{let i=new y(o,s[n]);i.scale.setScalar(t),i.position.copy(e),r.add(i)},m=t=>e.levels.find(e=>e.id===t).z;for(let e of i.runs)t.includes(e.system)&&e.pts.forEach((t,n)=>{let r=m(e.levelId)+l[e.system],i=J([t[0],t[1],r]);n&&f(J([e.pts[n-1][0],e.pts[n-1][1],r]),i,e.system),p(i,d[e.system],e.system)});let h=e.levels[0],g=e.levels[e.levels.length-1],_={socket:300,switch:900,light:2450,panel:1500,outlet:550,exhaust:2500,inlet:2200};for(let e of i.points)if(t.includes(e.system)){let t=m(e.levelId),n=n=>J([e.at[0],e.at[1],t+n]);if(e.kind===`radiator`){let n=(e.len??800)/2,i=e.dir===`x`?{x0:e.at[0]-n,x1:e.at[0]+n,y0:e.at[1]-40,y1:e.at[1]+40}:{x0:e.at[0]-40,x1:e.at[0]+40,y0:e.at[1]-n,y1:e.at[1]+n};r.add(Y(M(i,t+120,t+620,`wall`),s.heat))}else e.kind===`riser`?e.levelId===h.id&&f(J([e.at[0],e.at[1],h.z-100]),J([e.at[0],e.at[1],g.z+(e.system===`sewer`?g.clearMm:0)]),e.system):e.kind===`outlet`?(f(n(l[e.system]),n(550),e.system),p(n(550),.05,e.system)):p(n(_[e.kind]??200),e.kind===`light`?.13:e.kind===`panel`||e.kind===`exhaust`?.16:.07,e.system)}return r}function nt(e){let t=(e-12)/12*Math.PI,n=Math.max(.08,Math.cos(t)*.9+.12);return new u(-Math.sin(t)*1.05,n,Math.cos(t)*.55+.35).normalize()}function rt(t,n){let i=new r,a=[t.main,t.bump,t.garage].filter(e=>e!==null),o=Math.min(...a.map(e=>e.x0))/1e3,s=Math.max(...a.map(e=>e.x1))/1e3,c=Math.min(...a.map(e=>e.y0))/1e3,l=Math.max(...a.map(e=>e.y1))/1e3,d=t.wallTopMm/1e3,p=new u((o+s)/2,d*.52,-(c+l)/2),m=Math.hypot(s-o,l-c,d*1.2)/2,g=new R;g.scale.setScalar(400);let _=g.material.uniforms;_.rayleigh.value=1.1,_.mieCoefficient.value=.0033,_.mieDirectionalG.value=.8,i.add(g);let b=new f(`#dfeaf5`,`#8c8468`,1.15),S=new h(`#fff1da`,3.6);S.castShadow=!0,S.shadow.mapSize.set(4096,4096),S.shadow.bias=-4e-4,S.shadow.normalBias=.03;let C=S.shadow.camera,w=m+12;C.left=C.bottom=-w,C.right=C.top=w,C.near=1,C.far=160,S.target.position.copy(p),i.add(b,S,S.target);let T=-t.plinthMm/1e3,E=new y(new v(420,72),X({map:se().map,roughness:1})),D=E.geometry.attributes.uv,O=E.geometry.attributes.position;for(let e=0;e<D.count;e++)D.setXY(e,O.getX(e),O.getY(e));E.rotation.x=-Math.PI/2,E.position.y=T,E.receiveShadow=!0,i.add(E),i.fog=new ee(`#cfdbe2`,70,330);let te=X({map:q().map,bumpMap:q().bump,bumpScale:2,roughness:.95}),k=[E],A=e=>{let n=Y(M(e,-t.plinthMm,-t.plinthMm+30,`step`).slice(-1),te);i.add(n),k.push(n)},j=t.porch,N=Math.round(t.plinthMm/160)*300;A({x0:j.x0+300,x1:j.x1-300,y0:c*1e3-11e3,y1:j.y0-N+300}),t.garage&&A({x0:t.garage.x0+300,x1:t.garage.x1-300,y0:c*1e3-11e3,y1:t.garage.y0});let ne=at(i,T,[o,s,c,l],t,k),P=new e(n),F=null,I=(e,n=!1)=>{let a=nt(e);n&&(a.z*=-1),t.spec.mirror&&(a.x*=-1),_.sunPosition.value.copy(a),S.position.copy(p).addScaledVector(a,70);let o=1-Math.min(1,a.y*1.6);S.color.set(`#fff3e0`).lerp(new x(`#ff9d52`),o*.8),S.intensity=3.6-o*1.4,b.intensity=1.15-o*.45;let s=new r,c=g.clone();c.material=g.material,s.add(c),F?.dispose(),F=P.fromScene(s,0,.1,500),i.environment=F.texture,i.environmentIntensity=.2};return I(14.5),{scene:i,trees:ne,extras:k,sky:g,setSun:I,centre:p,radius:m}}var Z=256;function it(e){let t=document.createElement(`canvas`);t.width=t.height=Z;let n=t.getContext(`2d`),r=11,i=()=>(r=Math.imul(r,0x41c64e6d)+12345&0x7fffffff)/0x7fffffff;for(let t=0;t<(e?340:190);t++){let t=i()*6.283,r=Math.sqrt(i())*Z*.42,a=Z/2+Math.cos(t)*r,o=Z/2+Math.sin(t)*r,s=.62+i()*.5;n.save(),n.translate(a,o),n.rotate(e?t+(i()-.5):i()*6.283),n.fillStyle=`rgb(${Math.round(205*s)},${Math.round(215*s)},${Math.round(190*s)})`,n.beginPath(),e?n.rect(-15,-1.6,30,3.2):n.ellipse(0,0,11,6,0,0,6.283),n.fill(),n.restore()}let a=new k(t);return a.colorSpace=j,a.anisotropy=4,a}function Q(e,t){let n=t,r=()=>(n=Math.imul(n,0x41c64e6d)+12345&0x7fffffff)/0x7fffffff,i=[],a=[],o=[],s=Array.from({length:9},()=>{let t=r()*6.283,n=Math.sqrt(r())*.24,i=.36+r()*.46;return e===`oval`?new u(Math.cos(t)*n*.55,i,Math.sin(t)*n*.55):new u(Math.cos(t)*n,i,Math.sin(t)*n)}),c=e===`fir`?760:620;for(let t=0;t<c;t++){let n=r()*6.283,c,l,d;if(e===`fir`){let e=r()**1.4,t=Math.floor(e*11)/11,i=(1-t)*.23*(.45+.55*Math.sqrt(r()));c=new u(Math.cos(n)*i,.08+t*.88+(.23*(1-t)-i)*.35,Math.sin(n)*i),l=new u(Math.cos(n),.55,Math.sin(n)).normalize(),d=.09+(1-t)*.07}else{let e=s[t%9],i=r()*2-1,a=Math.sqrt(1-i*i),o=.155*(.72+.28*r());l=new u(Math.cos(n)*a,i,Math.sin(n)*a),c=e.clone().addScaledVector(l,o),l=c.clone().sub(new u(0,.52,0)).normalize().lerp(l,.45).normalize(),d=.075+r()*.04}let f=new u(r()-.5,r()-.5,r()-.5).normalize(),p=new u().crossVectors(f,e===`fir`?new u(.1,1,.1):l).normalize(),m=e===`fir`?new u(Math.cos(n),-.35,Math.sin(n)).normalize():new u().crossVectors(l,p).normalize(),h=(e,t)=>c.clone().addScaledVector(p,e*d).addScaledVector(m,t*d),g=[h(-1,-1),h(1,-1),h(1,1),h(-1,1)],_=[[0,0],[1,0],[1,1],[0,1]];for(let e of[0,1,2,0,2,3])i.push(g[e].x,g[e].y,g[e].z),a.push(l.x,l.y,l.z),o.push(_[e][0],_[e][1])}let l=new g;return l.setAttribute(`position`,new S(i,3)),l.setAttribute(`normal`,new S(a,3)),l.setAttribute(`uv`,new S(o,2)),l}var $=null;function at(e,t,[r,i,a,o],s,c){let l=s.spec.widthMm*7+s.spec.depthMm*13+s.spec.beds,u=()=>(l=Math.imul(l,0x41c64e6d)+12345&0x7fffffff)/0x7fffffff,d=[];if(!$){let e=it(!1),t=it(!0),n=(e,t)=>X({color:e,map:t,alphaTest:.45,side:2,roughness:1});$={crowns:[Q(`round`,3),Q(`round`,17),Q(`oval`,29),Q(`fir`,5)],leaf:[`#6f9440`,`#7fa050`,`#5c8540`,`#93a653`].map(t=>n(t,e)),fir:n(`#4f7348`,t),bark:X({color:`#66533f`,roughness:1}),birch:X({color:`#dedbd2`,roughness:1}),trunk:new E(.018,.034,1,8)}}let f=$,p=(e,t,n,r)=>{let i=new y(e,t);return i.position.y=n,i.scale.set(...r),i.castShadow=i.receiveShadow=!0,i},m=(r,i,a,o=u()<.28)=>{let s=new n,c=o?3:Math.floor(u()*3);s.position.set(r,t-.05,i),s.rotation.y=u()*6,s.add(p(f.trunk,c===2?f.birch:f.bark,a*.32,[a,a*.66,a]),p(f.crowns[c],o?f.fir:f.leaf[Math.floor(u()*4)],0,[a,a,a])),e.add(s),d.push(s)},h=(r+i)/2,g=-(a+o)/2;for(let e=0;e<26;e++){let t=e/26*Math.PI*2+u()*.15,n=27+u()*14;m(h+Math.cos(t)*n,g+Math.sin(t)*n,8+u()*5)}for(let e=0;e<120;e++){let t=e/120*Math.PI*2+u()*.05,n=62+u()*34;m(h+Math.cos(t)*n,g+Math.sin(t)*n,12+u()*8,u()<.45)}for(let[e,t]of[[r-8,o+5],[i+6,o+7]])m(e-u(),-(t+u()),6.5+u()*2,!1);let _=s.porch.x0/1e3-.5,v=s.porch.x1/1e3+.5,b=e=>s.bump&&e>s.bump.x0/1e3-.4&&e<s.bump.x1/1e3+.4?s.bump.y0/1e3:0;for(let n=s.main.x0/1e3+.5;n<s.main.x1/1e3-.3;n+=.6+u()*.4)if(n<_||n>v){let r=1.15+u()*.6,i=p(f.crowns[Math.floor(u()*2)],f.leaf[Math.floor(u()*4)],t-r*.26,[r,r*.85,r]);i.position.x=n,i.position.z=-(b(n)-.75),i.rotation.y=u()*6,e.add(i),c.push(i)}return d}function ot(e){let n=new t({antialias:!0,preserveDrawingBuffer:!0,...e?{canvas:e}:{}});return n.shadowMap.enabled=!0,n.shadowMap.type=1,n.toneMapping=4,n.toneMappingExposure=.66,n}function st(e,t,n,r,i=!1){let a=(i?[34,-128,146,-40]:[-32,-128,148,40])[t]*(r?-1:1)*(Math.PI/180),o=new _(30,n,.1,900),s=e.radius*.95/Math.tan(30*Math.PI/360)/Math.min(1,n*.78),c=t===2?.2:.095;return o.position.set(e.centre.x+Math.sin(a)*s*Math.cos(c),e.centre.y+s*Math.sin(c),e.centre.z+Math.cos(a)*s*Math.cos(c)),o.lookAt(e.centre.x,e.centre.y+e.radius*.1,e.centre.z),o}function ct(e,t){let n=t.position.clone().sub(e.centre).setY(0),r=n.length();n.normalize();for(let t of e.trees){let i=t.position.clone().sub(e.centre).setY(0),a=i.dot(n),o=Math.sqrt(Math.max(0,i.lengthSq()-a*a));t.visible=!(a>0&&a<r+12&&o<e.radius*1.15+5-a/r*e.radius*.6)}}export{ct as clearView,st as cornerCamera,ue as houseGroup,et as levelGroup,tt as netGroup,ot as renderer,rt as stage,nt as sunDirection,J as toScene};