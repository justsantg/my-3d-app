import { useEffect, useRef, useState, useMemo } from 'react'
import * as THREE from 'three'

export default function GeometryExplorer() {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const currentMeshRef = useRef<THREE.Mesh | null>(null)
  const animRef = useRef<number | null>(null)

  // Estados
  const [wireframe, setWireframe] = useState<boolean>(false)
  const [autoRotate, setAutoRotate] = useState<boolean>(true)
  const [selectedGeometry, setSelectedGeometry] = useState<string>('BoxGeometry')
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true)
  
  // Estados para controles de cámara
  const [mouseDown, setMouseDown] = useState<boolean>(false)
  const [lastMousePos, setLastMousePos] = useState<{x: number, y: number}>({ x: 0, y: 0 })
  const [cameraDistance, setCameraDistance] = useState<number>(5)
  const [cameraRotation, setCameraRotation] = useState<{x: number, y: number}>({ x: 0, y: 0 })

  // Refs espejo
  const wireframeRef = useRef(wireframe)
  const autoRotateRef = useRef(autoRotate)

  // Categorización de geometrías usando useMemo
  const geometryCategories = useMemo(() => ({
    'Primitivas Básicas': [
      {
        key: 'BoxGeometry',
        name: 'Cubo (BoxGeometry)',
        description: 'Geometría cúbica con 6 caras rectangulares',
        params: '(1.5, 1.5, 1.5)',
        create: () => new THREE.BoxGeometry(1.5, 1.5, 1.5)
      },
      {
        key: 'SphereGeometry',
        name: 'Esfera (SphereGeometry)',
        description: 'Esfera paramétrica con segmentos configurables',
        params: '(1, 32, 16)',
        create: () => new THREE.SphereGeometry(1, 32, 16)
      },
      {
        key: 'CylinderGeometry',
        name: 'Cilindro (CylinderGeometry)',
        description: 'Cilindro con radios superior e inferior',
        params: '(1, 1, 2, 32)',
        create: () => new THREE.CylinderGeometry(1, 1, 2, 32)
      },
      {
        key: 'ConeGeometry',
        name: 'Cono (ConeGeometry)',
        description: 'Cono circular con base configurable',
        params: '(1, 2, 32)',
        create: () => new THREE.ConeGeometry(1, 2, 32)
      }
    ],
    'Formas Planas': [
      {
        key: 'PlaneGeometry',
        name: 'Plano (PlaneGeometry)',
        description: 'Superficie plana rectangular',
        params: '(2, 2, 1, 1)',
        create: () => new THREE.PlaneGeometry(2, 2, 1, 1)
      },
      {
        key: 'CircleGeometry',
        name: 'Círculo (CircleGeometry)',
        description: 'Superficie circular plana',
        params: '(1, 32)',
        create: () => new THREE.CircleGeometry(1, 32)
      },
      {
        key: 'RingGeometry',
        name: 'Anillo (RingGeometry)',
        description: 'Anillo plano con radio interno y externo',
        params: '(0.5, 1, 32)',
        create: () => new THREE.RingGeometry(0.5, 1, 32)
      }
    ],
    'Formas Complejas': [
      {
        key: 'TorusGeometry',
        name: 'Toro (TorusGeometry)',
        description: 'Toro (donut) con radio mayor y menor',
        params: '(1, 0.3, 16, 100)',
        create: () => new THREE.TorusGeometry(1, 0.3, 16, 100)
      },
      {
        key: 'DodecahedronGeometry',
        name: 'Dodecaedro (DodecahedronGeometry)',
        description: 'Poliedro regular con 12 caras pentagonales',
        params: '(1, 0)',
        create: () => new THREE.DodecahedronGeometry(1, 0)
      },
      {
        key: 'IcosahedronGeometry',
        name: 'Icosaedro (IcosahedronGeometry)',
        description: 'Poliedro regular con 20 caras triangulares',
        params: '(1, 0)',
        create: () => new THREE.IcosahedronGeometry(1, 0)
      }
    ]
  }), [])

  // Sync React -> Ref
  useEffect(() => {
    wireframeRef.current = wireframe
  }, [wireframe])

  useEffect(() => {
    autoRotateRef.current = autoRotate
  }, [autoRotate])

  // Manejadores de eventos para controles de cámara
  const handleMouseDown = (e: React.MouseEvent) => {
    if (selectedGeometry === 'NarutoModel') return
    setMouseDown(true)
    setLastMousePos({ x: e.clientX, y: e.clientY })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!mouseDown || selectedGeometry === 'NarutoModel') return
    
    const deltaX = e.clientX - lastMousePos.x
    const deltaY = e.clientY - lastMousePos.y
    
    setCameraRotation(prev => ({
      x: prev.x + deltaY * 0.01,
      y: prev.y + deltaX * 0.01
    }))
    
    setLastMousePos({ x: e.clientX, y: e.clientY })
  }

  const handleMouseUp = () => {
    setMouseDown(false)
  }

  const handleWheel = (e: React.WheelEvent) => {
    if (selectedGeometry === 'NarutoModel') return
    e.preventDefault()
    setCameraDistance(prev => Math.max(1, Math.min(20, prev + e.deltaY * 0.01)))
  }

  // Inicialización de Three.js
  useEffect(() => {
    if (!mountRef.current) return
    console.log("🎬 Inicializando escena...")

    // Escena
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0a0a0a)
    sceneRef.current = scene

    // Cámara
    const { width, height } = mountRef.current.getBoundingClientRect()
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000)
    camera.position.set(3, 2, cameraDistance)
    cameraRef.current = camera

    // Renderer
    if (rendererRef.current) {
      rendererRef.current.dispose()
      if (mountRef.current.contains(rendererRef.current.domElement)) {
        mountRef.current.removeChild(rendererRef.current.domElement)
      }
    }
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(window.devicePixelRatio)
    rendererRef.current = renderer
    mountRef.current.appendChild(renderer.domElement)

    // Luces
    const ambient = new THREE.AmbientLight(0xffffff, 0.35)
    const dir = new THREE.DirectionalLight(0xffffff, 0.9)
    dir.position.set(5, 5, 5)
    scene.add(ambient, dir)

    // Helpers
    const axes = new THREE.AxesHelper(2)
    const grid = new THREE.GridHelper(10, 10, 0x444444, 0x222222)
    scene.add(axes, grid)

    // Animación
    const animate = () => {
      animRef.current = requestAnimationFrame(animate)
      if (autoRotateRef.current && currentMeshRef.current) {
        currentMeshRef.current.rotation.x += 0.01
        currentMeshRef.current.rotation.y += 0.015
      }
      
      // Actualizar posición de cámara basada en controles
      if (cameraRef.current) {
        const camera = cameraRef.current
        const radius = cameraDistance
        const theta = cameraRotation.y
        const phi = Math.max(0.1, Math.min(Math.PI - 0.1, cameraRotation.x + Math.PI / 2))
        
        camera.position.x = radius * Math.sin(phi) * Math.cos(theta)
        camera.position.y = radius * Math.cos(phi)
        camera.position.z = radius * Math.sin(phi) * Math.sin(theta)
        camera.lookAt(0, 0, 0)
      }
      
      renderer.render(scene, camera)
    }
    animate()

    // Resize
    const handleResize = () => {
      if (!mountRef.current) return
      const rect = mountRef.current.getBoundingClientRect()
      const w = rect.width || 800
      const h = rect.height || 600
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    // Cleanup
    return () => {
      console.log("🧹 Limpiando escena...")
      window.removeEventListener('resize', handleResize)
      if (animRef.current) cancelAnimationFrame(animRef.current)
      renderer.dispose()
      scene.clear()
    }
  }, [cameraDistance, cameraRotation])

  // Cambio de geometría
  useEffect(() => {
    if (!sceneRef.current) return

    // Caso especial para el modelo de Naruto
    if (selectedGeometry === 'NarutoModel') {
      // Remover mesh anterior si existe
      if (currentMeshRef.current) {
        sceneRef.current.remove(currentMeshRef.current)
        currentMeshRef.current.geometry.dispose()
        ;(currentMeshRef.current.material as THREE.Material).dispose()
        currentMeshRef.current = null
      }
      console.log(`✅ Mostrando modelo Naruto via iframe`)
      return
    }

    // Buscar la geometría seleccionada
    const allGeometries = Object.values(geometryCategories).flat()
    const geometryData = allGeometries.find(g => g.key === selectedGeometry)
    
    if (!geometryData || !geometryData.create) return

    // Remover mesh anterior
    if (currentMeshRef.current) {
      sceneRef.current.remove(currentMeshRef.current)
      currentMeshRef.current.geometry.dispose()
      ;(currentMeshRef.current.material as THREE.Material).dispose()
    }

    // Crear nueva geometría
    const geometry = geometryData.create()
    const material = new THREE.MeshPhongMaterial({ 
      color: '#44aa88', 
      wireframe: wireframeRef.current 
    })
    const mesh = new THREE.Mesh(geometry, material)
    
    currentMeshRef.current = mesh
    sceneRef.current.add(mesh)
    
    console.log(`✅ Geometría cambiada a: ${selectedGeometry}`)
  }, [selectedGeometry, geometryCategories])

  // Wireframe dinámico
  useEffect(() => {
    const mesh = currentMeshRef.current
    if (!mesh) return
    const mat = mesh.material as THREE.MeshPhongMaterial
    mat.wireframe = wireframe
    mat.needsUpdate = true
    console.log("✅ Wireframe aplicado:", wireframe)
  }, [wireframe])

  return (
    <div style={{ width: '100%', height: '100vh', position: 'relative', display: 'flex' }}>
      {/* Panel lateral */}
      <div style={{
        width: sidebarOpen ? '320px' : '0px',
        height: '100%',
        backgroundColor: '#1a1a1a',
        borderRight: '2px solid #333',
        overflowY: 'auto',
        overflowX: 'hidden',
        transition: 'width 0.3s ease',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {sidebarOpen && (
          <div style={{ padding: '16px' }}>
            <h2 style={{ color: '#fff', margin: '0 0 20px 0', fontSize: '18px' }}>
              🔺 Explorador de Geometrías
            </h2>
            
            {Object.entries(geometryCategories).map(([category, geometries]) => (
              <div key={category} style={{ marginBottom: '24px' }}>
                <h3 style={{ 
                  color: '#888', 
                  fontSize: '14px', 
                  margin: '0 0 12px 0',
                  textTransform: 'uppercase',
                  letterSpacing: '1px'
                }}>
                  {category}
                </h3>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {geometries.map((geom) => (
                    <button
                      key={geom.key}
                      onClick={() => setSelectedGeometry(geom.key)}
                      style={{
                        padding: '12px',
                        backgroundColor: selectedGeometry === geom.key ? '#44aa88' : '#2a2a2a',
                        color: selectedGeometry === geom.key ? '#000' : '#fff',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'all 0.2s ease',
                        fontSize: '13px',
                        fontWeight: selectedGeometry === geom.key ? 'bold' : 'normal'
                      }}
                      onMouseEnter={(e) => {
                        const target = e.target as HTMLButtonElement
                        if (selectedGeometry !== geom.key) {
                          target.style.backgroundColor = '#3a3a3a'
                        }
                      }}
                      onMouseLeave={(e) => {
                        const target = e.target as HTMLButtonElement
                        if (selectedGeometry !== geom.key) {
                          target.style.backgroundColor = '#2a2a2a'
                        }
                      }}
                    >
                      <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
                        {geom.name}
                      </div>
                      <div style={{ fontSize: '11px', opacity: 0.8, marginBottom: '4px' }}>
                        {geom.description}
                      </div>
                      <div style={{ fontSize: '10px', opacity: 0.6, fontFamily: 'monospace' }}>
                        Params: {geom.params}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Área del canvas */}
      <div style={{ flex: 1, position: 'relative' }}>
        {selectedGeometry === 'NarutoModel' ? (
          // Mostrar iframe de Sketchfab para el modelo de Naruto
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="sketchfab-embed-wrapper" style={{ width: '90%', height: '90%' }}>
              <iframe 
                title="naruto fortnite" 
                frameBorder="0" 
                allowFullScreen 
                mozAllowFullScreen={true}
                webkitAllowFullScreen={true}
                allow="autoplay; fullscreen; xr-spatial-tracking" 
                xr-spatial-tracking="" 
                execution-while-out-of-viewport="" 
                execution-while-not-rendered="" 
                web-share="" 
                src="https://sketchfab.com/models/65dd3a77337d498cae8a170899060fef/embed"
                style={{ width: '100%', height: '100%', border: 'none', borderRadius: '8px' }}
              />
              <p style={{ 
                fontSize: '13px', 
                fontWeight: 'normal', 
                margin: '5px', 
                color: '#4A4A4A',
                textAlign: 'center'
              }}>
                <a href="https://sketchfab.com/3d-models/naruto-fortnite-65dd3a77337d498cae8a170899060fef?utm_medium=embed&utm_campaign=share-popup&utm_content=65dd3a77337d498cae8a170899060fef" 
                   target="_blank" 
                   rel="nofollow" 
                   style={{ fontWeight: 'bold', color: '#1CAAD9', textDecoration: 'none' }}>
                  naruto fortnite
                </a> by{' '}
                <a href="https://sketchfab.com/rocklee.ff123?utm_medium=embed&utm_campaign=share-popup&utm_content=65dd3a77337d498cae8a170899060fef" 
                   target="_blank" 
                   rel="nofollow" 
                   style={{ fontWeight: 'bold', color: '#1CAAD9', textDecoration: 'none' }}>
                  rocklee.ff123
                </a> on{' '}
                <a href="https://sketchfab.com?utm_medium=embed&utm_campaign=share-popup&utm_content=65dd3a77337d498cae8a170899060fef" 
                   target="_blank" 
                   rel="nofollow" 
                   style={{ fontWeight: 'bold', color: '#1CAAD9', textDecoration: 'none' }}>
                  Sketchfab
                </a>
              </p>
            </div>
          </div>
        ) : (
          // Mostrar canvas Three.js para geometrías normales
          <div 
            ref={mountRef} 
            style={{ width: '100%', height: '100%', cursor: mouseDown ? 'grabbing' : 'grab' }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
          />
        )}

        {/* Controles superiores */}
        <div style={{ 
          position: 'absolute', 
          right: 12, 
          top: 12, 
          display: 'flex',
          gap: 8,
          alignItems: 'center'
        }}>
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{
              padding: '8px 12px',
              backgroundColor: '#2a2a2a',
              color: '#fff',
              border: '1px solid #444',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            {sidebarOpen ? '⬅️ Ocultar' : '➡️ Mostrar'}
          </button>
          
          <button 
            onClick={() => setAutoRotate(!autoRotate)}
            style={{
              padding: '8px 12px',
              backgroundColor: autoRotate ? '#44aa88' : '#2a2a2a',
              color: autoRotate ? '#000' : '#fff',
              border: '1px solid #444',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            {autoRotate ? '⏸️ Pausar Rotación' : '▶️ Reanudar Rotación'}
          </button>
          
          <button 
            onClick={() => setWireframe(!wireframe)}
            style={{
              padding: '8px 12px',
              backgroundColor: wireframe ? '#44aa88' : '#2a2a2a',
              color: wireframe ? '#000' : '#fff',
              border: '1px solid #444',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            {wireframe ? '🔲 Sólido' : '🔳 Wireframe'}
          </button>
        </div>

        {/* Información de la geometría actual */}
        <div style={{
          position: 'absolute',
          bottom: 12,
          left: 12,
          backgroundColor: 'rgba(26, 26, 26, 0.9)',
          color: '#fff',
          padding: '12px',
          borderRadius: '6px',
          fontSize: '14px',
          maxWidth: '300px'
        }}>
          <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
            {selectedGeometry === 'NarutoModel' ? 'Modelo 3D Actual:' : 'Geometría Actual:'}
          </div>
          <div style={{ opacity: 0.8 }}>
            {Object.values(geometryCategories).flat().find(g => g.key === selectedGeometry)?.name || selectedGeometry}
          </div>
          {selectedGeometry !== 'NarutoModel' && (
            <div style={{ fontSize: '12px', opacity: 0.6, marginTop: '8px' }}>
              💡 Arrastra para rotar • Scroll para zoom
            </div>
          )}
        </div>
      </div>
    </div>
  )
}