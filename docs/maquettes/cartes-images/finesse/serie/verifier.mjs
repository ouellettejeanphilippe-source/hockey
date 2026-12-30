import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
const lire = nom => readFileSync(new URL(nom, import.meta.url))
const json = nom => JSON.parse(lire(nom))
const ids = new Set(), dessins = new Set()
for(let an=1970;an<=2020;an+=10){
  const liste=json(an+'.json')
  assert.equal(liste.length,30)
  for(const vue of ['match','portrait','mix']) assert(lire(an+'-'+vue+'.jpg').length>0)
  for(const {id,file,channels,alpha,name} of liste){
    assert(!ids.has(id),id)
    ids.add(id)
    const f=json(file)
    assert.equal(f.name,name)
    assert.equal(f.colors.length,3)
    assert(channels.every(x=>x>0)&&alpha>45,id)
    assert(f.logo && f.photo.length===4 && f.labels.length,id)
    assert(f.labels.every(l=>l.key in f.example && l.font && l.w>0 && l.h>0),id)
    for(const path of [f.frame,f.mask]){
      const buf=lire(new URL(path,new URL(file,import.meta.url)))
      assert.equal(buf.toString('ascii',1,4),'PNG')
      assert.equal(buf.readUInt32BE(16),500)
      assert.equal(buf.readUInt32BE(20),700)
      if(path===f.frame)dessins.add(createHash('sha256').update(buf).digest('hex'))
    }
  }
}
assert.equal(dessins.size,180)
console.log(ids.size+' fiches et '+dessins.size+' cadres distincts vérifiés.')
