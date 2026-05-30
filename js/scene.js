// Modern-minimalist 3D room + product loader + offscreen thumbnail renderer.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BUILDERS } from './builders.js';

// ──────────────────────────────────────────────────────────────────────────────
// RoomViewer — main 3D viewer attached to a container element.
// ──────────────────────────────────────────────────────────────────────────────
export class RoomViewer {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf3f1ec);

    const { clientWidth: W, clientHeight: H } = container;
    this.camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 100);
    this.camera.position.set(3.5, 2.2, 4.5);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(W, H);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 1.5;
    this.controls.maxDistance = 10;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.target.set(0, 0.8, 0);

    this._buildRoom();

    this.mixer       = null;
    this.doorAction  = null;
    this.product     = null;
    this.gltfLoader  = new GLTFLoader();

    this._isOpen      = false;
    this._isAnimating = false;

    window.addEventListener('resize', () => this._handleResize());

    this.clock    = new THREE.Clock();
    this._animate = this._animate.bind(this);
    this._animate();
  }

  // Modern, clean room: white walls, light oak floor, soft daylight.
  _buildRoom() {
    const s = this.scene;

    // Lights -----------------------------------------------------------------
    s.add(new THREE.AmbientLight(0xffffff, 0.55));
    s.add(new THREE.HemisphereLight(0xfff7e6, 0xeaeaea, 0.55));

    const key = new THREE.DirectionalLight(0xfff4dc, 2.2);
    key.position.set(5, 7, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, {
      near: 0.5, far: 25, left: -6, right: 6, top: 8, bottom: -2,
    });
    key.shadow.bias = -0.0005;
    s.add(key);

    const fill = new THREE.DirectionalLight(0xc8d8f0, 0.45);
    fill.position.set(-5, 3, -2);
    s.add(fill);

    // Soft warm window glow
    const winGlow = new THREE.PointLight(0xfff0d0, 0.6, 8, 1.5);
    winGlow.position.set(0.8, 2.2, -2.6);
    s.add(winGlow);

    // Floor — light oak
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshStandardMaterial({ color: 0xd9c3a3, roughness: 0.85 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    s.add(floor);

    // Walls — matte white
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xf5f3ee, roughness: 1, metalness: 0,
    });

    const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.2), wallMat);
    back.position.set(0, 2.6, -3);
    back.receiveShadow = true;
    s.add(back);

    const left = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.2), wallMat);
    left.rotation.y = Math.PI / 2;
    left.position.set(-3, 2.6, 0);
    left.receiveShadow = true;
    s.add(left);

    // Thin baseboards
    const bbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const bbBack = new THREE.Mesh(new THREE.BoxGeometry(14, 0.08, 0.02), bbMat);
    bbBack.position.set(0, 0.04, -2.985);
    s.add(bbBack);
    const bbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 14), bbMat);
    bbLeft.position.set(-2.985, 0.04, 0);
    s.add(bbLeft);

    // Window on back wall (decorative)
    const winFrameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 0.04), winFrameMat);
    winFrame.position.set(0.8, 2.2, -2.97);
    s.add(winFrame);

    // Glass — slight tint
    const winGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 1.4),
      new THREE.MeshStandardMaterial({
        color: 0xc7dcf0, transparent: true, opacity: 0.55,
        roughness: 0.1, metalness: 0,
      })
    );
    winGlass.position.set(0.8, 2.2, -2.95);
    s.add(winGlass);

    // Window crossbar (single horizontal divider — minimalist)
    const cbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    const cb = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.04, 0.02), cbMat);
    cb.position.set(0.8, 2.2, -2.94);
    s.add(cb);

    // Subtle light gray rug under product (modern accent)
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.4),
      new THREE.MeshStandardMaterial({ color: 0xe5e3dc, roughness: 0.95 })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.005;
    rug.receiveShadow = true;
    s.add(rug);
  }

  clearProduct() {
    if (this.product) {
      this.scene.remove(this.product);
      this.product.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
        }
      });
      this.product = null;
    }
    this.mixer        = null;
    this.doorAction   = null;
    this._isOpen      = false;
    this._isAnimating = false;
  }

  async loadProduct(product) {
    this.clearProduct();
    if (product.glb) {
      await this._loadGLB(product);
    } else if (product.builder) {
      this._loadBuilder(product);
    }
    this._frameProduct(product);
  }

  _loadGLB(product) {
    return new Promise((resolve, reject) => {
      this.gltfLoader.load(
        product.glb,
        (gltf) => {
          const m = gltf.scene;
          m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

          // scale to product height, then drop to floor and center horizontally
          const bb1   = new THREE.Box3().setFromObject(m);
          const size  = bb1.getSize(new THREE.Vector3());
          const targetH = product.dims?.h || 2;
          const scale = targetH / size.y;
          m.scale.setScalar(scale);

          const bb2 = new THREE.Box3().setFromObject(m);
          const c2  = bb2.getCenter(new THREE.Vector3());
          m.position.x -= c2.x;
          m.position.y -= bb2.min.y;
          m.position.z -= c2.z;
          m.position.z = -1; // back against the wall a bit
          this.scene.add(m);
          this.product = m;

          // door animation if present
          if (gltf.animations.length > 0) {
            this.mixer = new THREE.AnimationMixer(m);
            const action = this.mixer.clipAction(gltf.animations[0]);
            action.setLoop(THREE.LoopOnce, 1);
            action.clampWhenFinished = true;
            action.time = 0;
            action.play();
            action.paused = true;
            this.doorAction = action;

            this.mixer.addEventListener('finished', () => {
              this._isAnimating = false;
              this._isOpen = !this._isOpen;
              this._cb && this._cb(this._isOpen);
            });
          }
          resolve();
        },
        undefined,
        reject
      );
    });
  }

  _loadBuilder(product) {
    const builder = BUILDERS[product.builder];
    if (!builder) return;
    const m = builder(product);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    // place against back wall, slightly forward
    m.position.z = -0.8;
    this.scene.add(m);
    this.product = m;
  }

  _frameProduct(product) {
    const dims = product.dims || { w: 1, h: 1, d: 1 };
    const maxDim = Math.max(dims.w, dims.h, dims.d);
    const dist   = maxDim * 1.9 + 1.2;
    this.camera.position.set(dist * 0.85, dims.h * 0.9 + 0.4, dist);
    this.controls.target.set(0, dims.h * 0.45, -0.6);
    this.controls.update();
  }

  toggleAnimation() {
    if (!this.doorAction || this._isAnimating) return false;
    this._isAnimating = true;
    if (!this._isOpen) {
      this.doorAction.timeScale = 1;
      if (this.doorAction.time >= this.doorAction.getClip().duration - 0.01) this.doorAction.time = 0;
    } else {
      this.doorAction.timeScale = -1;
      if (this.doorAction.time <= 0.01) this.doorAction.time = this.doorAction.getClip().duration;
    }
    this.doorAction.paused = false;
    this.doorAction.play();
    return true;
  }

  onAnimationToggle(cb) { this._cb = cb; }

  hasAnimation() { return !!this.doorAction; }

  _handleResize() {
    const W = this.container.clientWidth;
    const H = this.container.clientHeight;
    if (!W || !H) return;
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(W, H);
  }

  _animate() {
    requestAnimationFrame(this._animate);
    if (this.mixer) this.mixer.update(this.clock.getDelta());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// ThumbnailRenderer — renders each product to a PNG data URL for the shop card.
// Single offscreen WebGL renderer, reused across products.
// ──────────────────────────────────────────────────────────────────────────────
export class ThumbnailRenderer {
  constructor(size = 360) {
    this.size = size;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(size, size);
    this.renderer.setPixelRatio(2);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.gltfLoader = new GLTFLoader();
  }

  async render(product) {
    const scene = new THREE.Scene();
    scene.background = null;

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(3, 5, 3);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, {
      near: 0.1, far: 15, left: -3, right: 3, top: 4, bottom: -1,
    });
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xd6e3ff, 0.5);
    fill.position.set(-3, 2, -2);
    scene.add(fill);

    // Soft circular ground for shadow
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(2.5, 40),
      new THREE.MeshStandardMaterial({ color: 0xf3eee5, roughness: 0.9 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    let mesh;
    if (product.glb) {
      const gltf = await this.gltfLoader.loadAsync(product.glb);
      mesh = gltf.scene;
    } else if (product.builder) {
      mesh = BUILDERS[product.builder](product);
    }
    if (!mesh) return null;

    mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

    // Scale to product height, drop to ground, center
    const bb1 = new THREE.Box3().setFromObject(mesh);
    const sz  = bb1.getSize(new THREE.Vector3());
    const targetH = product.dims?.h || sz.y;
    const scale = targetH / sz.y;
    mesh.scale.setScalar(scale);

    const bb2 = new THREE.Box3().setFromObject(mesh);
    const c2  = bb2.getCenter(new THREE.Vector3());
    mesh.position.x -= c2.x;
    mesh.position.y -= bb2.min.y;
    mesh.position.z -= c2.z;
    scene.add(mesh);

    const dims   = product.dims || { w: sz.x, h: sz.y, d: sz.z };
    const maxDim = Math.max(dims.w, dims.h, dims.d);
    const dist   = maxDim * 1.7 + 0.5;

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(dist * 0.95, dims.h * 0.9 + 0.2, dist * 1.05);
    camera.lookAt(0, dims.h * 0.4, 0);

    this.renderer.render(scene, camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');

    // Dispose to free GPU memory
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      }
    });
    return dataUrl;
  }

  dispose() { this.renderer.dispose(); }
}
