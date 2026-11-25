'use client'

import { useEffect, useId, useRef } from 'react'
import gsap from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import '../styles/ServiceFlowChart.css'

gsap.registerPlugin(MotionPathPlugin)

const SCALE_Y = [1, 1, 1, -1, -1, -1, 1, 1, 1, -1, -1, -1]

export default function ServiceFlowChart({
  steps = [],
  label = 'Integrated Delivery',
}) {
  const rootRef = useRef(null)
  const uid = useId().replace(/:/g, '')
  const titles = steps.map((step) => step.title)

  useEffect(() => {
    const root = rootRef.current
    if (!root || steps.length < 4) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const svg = root.querySelector('.service-flow__svg')
    const cards = gsap.utils.toArray('.service-flow__card', root)
    const textPaths = gsap.utils.toArray('.service-flow__text-path', root)
    const pointers = gsap.utils.toArray('.service-flow__pointer', root)
    const track2 = root.querySelector(`#flow-track2-${uid}`)
    const track3 = root.querySelector(`#flow-track3-${uid}`)

    const ctx = gsap.context(() => {
      gsap.set(root, { autoAlpha: 1 })
      gsap.set(cards, { opacity: reduceMotion ? 1 : 0.15 })
      gsap.set(textPaths, {
        opacity: reduceMotion ? 0.25 : 0,
        attr: { 'letter-spacing': reduceMotion ? 1 : 40 },
      })

      pointers.forEach((pointer, i) => {
        const pos = (1 / pointers.length) * (i + 0.5)
        gsap.set(pointer, {
          opacity: reduceMotion ? 1 : 0,
          scale: reduceMotion ? 1 : 0.5,
          motionPath: {
            path: track2,
            align: track2,
            alignOrigin: [0.5, 0.5],
            start: pos,
            end: pos,
            autoRotate: true,
          },
        })
        if (reduceMotion) {
          gsap.set(pointer, { scaleX: 1, scaleY: SCALE_Y[i] ?? 1 })
        }
      })

      if (reduceMotion) {
        svg?.classList.add('is-active')
        return
      }

      gsap
        .timeline({
          defaults: { duration: 3 },
          onComplete: () => {
            svg?.classList.add('is-active')
          },
        })
        .to(cards, { opacity: 1, stagger: 0.75 }, 0)
        .to(svg, { '--strokeDashoffset': '0px' }, 0)
        .to(
          pointers,
          {
            opacity: 1,
            scaleX: 1,
            scaleY: (index) => SCALE_Y[index] ?? 1,
            stagger: 0.05,
            duration: 0.5,
          },
          2,
        )
        .set(textPaths, { opacity: 0.5, stagger: 0.5 }, 0.25)
        .to(
          textPaths,
          {
            opacity: 0.25,
            attr: { 'letter-spacing': 1 },
            stagger: 0.5,
            duration: 0.9,
          },
          0.5,
        )
        .to(track3, { opacity: 0, duration: 1.5 }, 2)
    }, root)

    return () => ctx.revert()
  }, [steps, uid])

  if (steps.length < 4) return null

  return (
    <div className="service-flow" ref={rootRef} aria-label={`${label} flowchart`}>
      <div className="service-flow__stage">
        <div className="service-flow__world">
          <svg
            className="service-flow__svg"
            width="200"
            height="200"
            viewBox="0 0 200 200"
            aria-hidden="true"
          >
            <g className="service-flow__text-paths">
              <text direction="rtl">
                <textPath
                  className="service-flow__text-path"
                  href={`#flow-tp1-${uid}`}
                  startOffset="80%"
                >
                  {titles[0]}
                </textPath>
              </text>
              <text>
                <textPath
                  className="service-flow__text-path"
                  href={`#flow-tp2-${uid}`}
                  startOffset="20%"
                >
                  {titles[1]}
                </textPath>
              </text>
              <text direction="rtl">
                <textPath
                  className="service-flow__text-path"
                  href={`#flow-tp3-${uid}`}
                  startOffset="75%"
                >
                  {titles[2]}
                </textPath>
              </text>
              <text>
                <textPath
                  className="service-flow__text-path"
                  href={`#flow-tp4-${uid}`}
                  startOffset="25%"
                >
                  {titles[3]}
                </textPath>
              </text>
            </g>

            <g>
              <use href={`#flow-pointer-${uid}`} fill="#14b8be" className="service-flow__pointer p1" />
              <use href={`#flow-pointer-${uid}`} fill="#12b5bb" className="service-flow__pointer p1" />
              <use href={`#flow-pointer-${uid}`} fill="#0a8a8f" className="service-flow__pointer p1" />
              <use href={`#flow-pointer-${uid}`} fill="#A1CE53" className="service-flow__pointer p2" />
              <use href={`#flow-pointer-${uid}`} fill="#72C372" className="service-flow__pointer p2" />
              <use href={`#flow-pointer-${uid}`} fill="#43B992" className="service-flow__pointer p2" />
              <use href={`#flow-pointer-${uid}`} fill="#12b5bb" className="service-flow__pointer p3" />
              <use href={`#flow-pointer-${uid}`} fill="#0a8a8f" className="service-flow__pointer p3" />
              <use href={`#flow-pointer-${uid}`} fill="#067076" className="service-flow__pointer p3" />
              <use href={`#flow-pointer-${uid}`} fill="#0a5a5f" className="service-flow__pointer p4" />
              <use href={`#flow-pointer-${uid}`} fill="#003a3e" className="service-flow__pointer p4" />
              <use href={`#flow-pointer-${uid}`} fill="#002428" className="service-flow__pointer p4" />
            </g>

            <g>
              <path
                id={`flow-track2-${uid}`}
                fill="none"
                stroke="none"
                d="m 58.9 -171.1 c -26 -40 -74 -52 -114 -27 -38 24 -50 74 -24 113 24 36 78 53 129 16 54 -39 107 -19 129 17 28 44 6 92 -26 113 -29 14 -62 21 -103 -10 -41 -31 -75 -28 -105 -9 -40 25 -46 82 -24 113 28 40 78 53 129 16 54 -39 106 -21 129 17 28 46 4 94 -27 113 -40 22 -87 13 -113 -28"
              />
              <use
                id={`flow-track3-${uid}`}
                href={`#flow-track-${uid}`}
                fill="none"
                className="service-flow__track-base"
              />
              <use href={`#flow-track-${uid}`} stroke="#002428" className="service-flow__track t4" />
              <use href={`#flow-track-${uid}`} stroke="#003a3e" className="service-flow__track t4" />
              <use href={`#flow-track-${uid}`} stroke="#0a5a5f" className="service-flow__track t4" />
              <use href={`#flow-track-${uid}`} stroke="#067076" className="service-flow__track t3" />
              <use href={`#flow-track-${uid}`} stroke="#0a8a8f" className="service-flow__track t3" />
              <use href={`#flow-track-${uid}`} stroke="#12b5bb" className="service-flow__track t3" />
              <use href={`#flow-track-${uid}`} stroke="#43B992" className="service-flow__track t2" />
              <use href={`#flow-track-${uid}`} stroke="#72C372" className="service-flow__track t2" />
              <use href={`#flow-track-${uid}`} stroke="#A1CE53" className="service-flow__track t2" />
              <use href={`#flow-track-${uid}`} stroke="#0a8a8f" className="service-flow__track t1" />
              <use href={`#flow-track-${uid}`} stroke="#12b5bb" className="service-flow__track t1" />
              <use href={`#flow-track-${uid}`} stroke="#14b8be" className="service-flow__track t1" />
            </g>
          </svg>

          <div className="service-flow__cards">
            {steps.slice(0, 4).map((step, index) => (
              <div
                key={step.title}
                className={`service-flow__node service-flow__node--${index + 1}`}
              >
                <button
                  type="button"
                  className="service-flow__card"
                  data-id={String(index + 1).padStart(2, '0')}
                  aria-label={`${step.title}: ${step.text}`}
                >
                  <span className="service-flow__card-face" aria-hidden="true" />
                  <span className="service-flow__card-label">{step.title}</span>
                </button>
                <p className="service-flow__caption">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Phone legend — absolute captions clip beside the rotated diagram */}
      <ol className="service-flow__legend">
        {steps.slice(0, 4).map((step) => (
          <li key={`legend-${step.title}`} className="service-flow__legend-item">
            <span className="service-flow__legend-title">{step.title}</span>
            <p className="service-flow__legend-text">{step.text}</p>
          </li>
        ))}
      </ol>

      <svg width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <path
            id={`flow-track-${uid}`}
            d="m 38.9 272.9 c 26 41 73 50 113 28 31 -19 55 -67 27 -113 -23 -38 -75 -56 -129 -17 -51 37 -101 24 -129 -16 -22 -31 -16 -88 24 -113 30 -19 64 -22 105 9 41 31 74 24 103 10 32 -21 54 -69 26 -113 -22 -36 -75 -56 -129 -17 -51 37 -105 20 -129 -16 -26 -39 -14 -89 24 -113 40 -25 88 -13 114 27"
          />
          <g id={`flow-pointer-${uid}`}>
            <path fill="none" stroke="none" d="M 27 0 54.8 27 27 54.8 -0 27 Z" />
            <path d="M 27 0 12.1 15 H 42.5 Z" />
          </g>
          <path
            id={`flow-tp1-${uid}`}
            d="m 49 -27 c -65 32 -130 8 -161 -38 -37 -56 -20 -128 35 -163 58 -36 127 -19 164 39"
          />
          <path
            id={`flow-tp2-${uid}`}
            d="m 27 -97 c 76 -54 151 -25 182 26 41 64 9 133 -37 163 -40 19 -85 29 -140 -8"
          />
          <path
            id={`flow-tp3-${uid}`}
            d="M 74 201 C -0 251 -72 232 -113 175 -146 131 -137 49 -77 13 -38 -12 6 -18 58 13"
          />
          <path
            id={`flow-tp4-${uid}`}
            d="m 50 127 c 67 -33 129 -7 158 42 41 66 6 135 -39 162 C 113 362 47 351 9 295"
          />
        </defs>
      </svg>
    </div>
  )
}
