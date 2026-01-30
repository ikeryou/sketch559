import { Func } from '../core/func';
import { MouseMgr } from '../core/MouseMgr';
import { Canvas } from './webgl/canvas';
import { Update } from '../libs/update';
import { Color, Mesh, Object3D, PlaneGeometry, Vector3 } from 'three';
import { MyShader } from './webgl/myShader';
import { PlaneShader } from './glsl/plane';
import { Util } from '../libs/util';

export class Contents extends Canvas {

  private _con:Object3D;
  private _planeShader: MyShader[] = []
  private _plane: Mesh
  private _light: Vector3 = new Vector3()
  private _colors: Color[] = []
  private _geo: Array<PlaneGeometry> = []

  constructor(opt: any) {
    super(opt);

    this._con = new Object3D();
    this.mainScene.add(this._con);

    this._planeShader[0] = new MyShader(new PlaneShader(), false)
    this._planeShader[1] = new MyShader(new PlaneShader(), false)
    const segA = 128 * 2
    this._geo[0] = new PlaneGeometry(1, 1, segA, segA)

    const segB = 128 * 0.5
    this._geo[1] = new PlaneGeometry(1, 1, segB, segB)

    this._plane = new Mesh(this._geo[0], this._planeShader[0].material)
    this._con.add(this._plane)

    this.renderer.forEach((_val, i) => {
      // this._colors.push(new Color(0x000000).offsetHSL([0.6, 0.7][i],0, 0))
      this._colors.push(new Color([0x000000, 0xffff00][i]))
    })

    this._resize();
  }


  protected _update(): void {
    super._update();

    const sw = this.renderSize.width;
    const sh = this.renderSize.height;

    const mx = MouseMgr.instance.easeNormal.x
    const my = MouseMgr.instance.easeNormal.y

    const rad = this._c * 0.25
    const radius = Math.max(sw, sh) * 1
    this._light.x = Math.sin(rad) * radius
    this._light.y = Math.cos(rad) * radius
    this._light.z = 0
    


    const s = Math.max(sw, sh) * 1;
    this._plane.scale.set(s, s, s)
    // this._plane.position.z = -500

    // シェーダーの更新（time uniformを更新）
    this._planeShader.forEach((shader) => {
      shader.update()

      shader.set('uCameraPosition', this.cameraOrth.position.toArray())

      shader.set('uZthreshold', Util.map(mx, 0, 2, -1, 1))
      shader.set('uNoiseStrength', 2)
      // shader.set('uZthreshold', 1.2)
      shader.set('uLightPosition', this._light.toArray())
      
      shader.set('uNoiseScale', Util.map(my, 2, 10, -1, 1))
    })

    
    // this._planeShader.set('uNoiseScale', Util.map(new Vector2(mx, my).distanceTo(new Vector2(0, 0)), 4, 10, 0, 1.5))

    if (this.isNowRenderFrame()) {
      this._plane.geometry = this._geo[0]
      this._planeShader[0].set('uReverse', 1.0)
      // this._planeShader[0].set('uNoiseStrength', 2)
      this._planeShader[0].set('uMaterialColor', this._colors[0])
      this._plane.material = this._planeShader[0].material
      this.renderer[0].render(this.mainScene, this.cameraOrth)

      this._plane.geometry = this._geo[1]
      // this._planeShader[1].set('uNoiseStrength', 2)
      this._planeShader[1].set('uReverse', 0.0)
      this._planeShader[1].set('uMaterialColor', this._colors[1])
      this._plane.material = this._planeShader[1].material
      this.renderer[1].render(this.mainScene, this.cameraOrth)
    }
  }

  public isNowRenderFrame(): boolean {
    return this.isRender && Update.instance.cnt % 1 == 0
  }

  _resize(): void {
    const w = Func.sw();
    const h = Func.sh();

    this.renderSize.width = w;
    this.renderSize.height = h;

    this._updateOrthCamera(this.cameraOrth, w, h);

    this.cameraPers.fov = 60;
    this._updatePersCamera(this.cameraPers, w, h);

    let pixelRatio: number = window.devicePixelRatio || 1;
    this.renderer.forEach((renderer,i) => {
      renderer.setPixelRatio([pixelRatio, pixelRatio][i]);
      renderer.setSize(w, h);
      renderer.clear();
    })
  }
}
