import * as T from 'three'

// Bake static pieces into a single vertex-coloured mesh for each moving part.
export class Model {
  private vertices:number[]=[]
  private colors:number[]=[]
  private normals:number[]=[]
  private put(g:T.BufferGeometry,c:number,x:number,y:number,z:number,rx=0,ry=0,rz=0) {
    g.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x,y,z)
    const pos=g.attributes.position,n=g.attributes.normal
    const tint=new T.Color(c)
    for(let i=0;i<(g.index?.count ?? pos.count);i++){
      const a=g.index?.getX(i) ?? i
      this.vertices.push(pos.getX(a),pos.getY(a),pos.getZ(a))
      this.normals.push(n.getX(a),n.getY(a),n.getZ(a))
      this.colors.push(tint.r,tint.g,tint.b)
    }
    return this
  }
  box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0,ry=0) {
    return this.put(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)
  }
  oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,ry=0,detail=0) {
    return this.put(new T.IcosahedronGeometry(1,detail).scale(w,h,d),c,x,y,z,0,ry,rz)
  }
  rod(c:number,x:number,y:number,z:number,top:number,bottom:number,h:number,rz=0,rx=0,ry=0,segments=9) {
    return this.put(new T.CylinderGeometry(top,bottom,h,segments),c,x,y,z,rx,ry,rz)
  }
  tube(c:number,r:number,pts:number[][]) {
    const curve=new T.CatmullRomCurve3(pts.map(([x,y,z])=>new T.Vector3(x,y,z)))
    return this.put(new T.TubeGeometry(curve,pts.length*3,r,6,false),c,0,0,0)
  }
  quad(c:number,a:number[],b:number[],d:number[],e:number[]){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...d,...a,...d,...e],3))
    g.computeVertexNormals()
    return this.put(g,c,0,0,0)
  }
  fin(c:number,pts:number[][],width=.018) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pts.flatMap(([x,y,z])=>[x,y,z-width,x,y,z+width]),3))
    g.setIndex([0,2,4,1,5,3,0,1,3,0,3,2,2,3,5,2,5,4,4,5,1,4,1,0])
    g.computeVertexNormals()
    return this.put(g,c,0,0,0)
  }
  mesh(glow=false) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    const m=new T.Mesh(g,glow?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):
      new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74}))
    m.castShadow=m.receiveShadow=!glow
    return m
  }
}
export function disposeGroup(group:T.Object3D) {
  group.traverse(obj=>{
    if(obj instanceof T.Mesh || obj instanceof T.Points) {
      obj.geometry.dispose()
      obj.material.dispose()
      if(obj instanceof T.InstancedMesh) obj.dispose()
    }
  })
  group.clear()
}
