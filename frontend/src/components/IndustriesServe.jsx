'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import '../styles/IndustriesServe.css'

gsap.registerPlugin(ScrollTrigger)

const industries = [
  {
    id: 'manufacturing',
    title: 'Manufacturing',
    text:
      'ERP, supply chain, and shop-floor visibility on Dynamics 365, with integrations that keep planning, finance, and operations aligned.',
    image:
      'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=900&q=80',
    alt: 'Engineer reviewing systems on a shop-floor workstation',
    ratio: 'a',
  },
  {
    id: 'distribution',
    title: 'Distribution',
    text:
      'Order-to-cash, inventory, and customer engagement systems that scale with complex multi-warehouse and channel models.',
    image:
      'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80',
    alt: 'Shipping containers stacked at a logistics yard',
    ratio: 'b',
  },
  {
    id: 'financial',
    title: 'Financial Services',
    text:
      'Secure CRM, automation, and analytics patterns suited to regulated environments and outcome-focused digital programs.',
    image:
      'https://cdn.pixabay.com/photo/2017/08/30/07/56/money-2696229_1280.jpg',
    alt: 'Secure financial planning with calculator and currency',
    ratio: 'c',
  },
  {
    id: 'professional',
    title: 'Professional Services',
    text:
      'Resource planning, client delivery, and reporting stacks that help firms run leaner engagements with cleaner data.',
    image:
      'https://cdn.pixabay.com/photo/2017/05/04/16/37/meeting-2284501_1280.jpg',
    alt: 'Client delivery meeting with a professional services team',
    ratio: 'd',
  },
  {
    id: 'retail',
    title: 'Retail & Commerce',
    text:
      'Unified commerce, customer data, and store operations platforms that connect digital and physical channels so merchandising, service, and fulfillment stay consistent.',
    image:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80',
    alt: 'Retail store aisle with merchandise on display',
    ratio: 'e',
  },
  {
    id: 'healthcare',
    title: 'Healthcare',
    text:
      'Patient engagement and operations systems built for care teams, with secure workflows that improve coordination, visibility, and service quality across clinical and support staff.',
    image:
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=900&q=80',
    alt: 'Healthcare facility corridor for clinical operations',
    ratio: 'f',
  },
  {
    id: 'energy',
    title: 'Energy & Utilities',
    text:
      'Asset, field service, and customer platforms for utility operators that improve response times, maintenance planning, and account operations across distributed networks.',
    image:
      'https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=900&q=80',
    alt: 'Wind turbines across an energy generation site',
    ratio: 'g',
  },
  {
    id: 'logistics',
    title: 'Logistics',
    text:
      'Fleet, warehouse, and delivery workflows connected end to end so inventory movement, partner handoffs, and customer commitments stay visible and actionable.',
    image:
      'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=900&q=80',
    alt: 'Delivery trucks staged for logistics operations',
    ratio: 'h',
  },
  {
    id: 'public-sector',
    title: 'Public Sector',
    text:
      'Secure case, citizen, and operations systems for agencies that need accountable delivery, clearer reporting, and platforms that support long-term public service goals.',
    image:
      'https://cdn.pixabay.com/photo/2016/11/29/09/16/architecture-1868667_1280.jpg',
    alt: 'Government and civic architecture exterior',
    ratio: 'i',
  },
  {
    id: 'technology',
    title: 'Technology',
    text:
      'CRM, subscription, and delivery platforms for product companies that need cleaner revenue operations, stronger customer journeys, and scalable support processes.',
    image:
      'https://cdn.pixabay.com/photo/2017/10/10/21/47/laptop-2838921_1280.jpg',
    alt: 'Technology workspace with laptop and digital tools',
    ratio: 'j',
  },
  {
    id: 'construction',
    title: 'Construction',
    text:
      'Project, finance, and field systems that keep builds on track with shared visibility across estimating, procurement, job costing, and on-site delivery teams.',
    image:
      'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=900&q=80',
    alt: 'Construction site with cranes and building framework',
    ratio: 'k',
  },
  {
    id: 'education',
    title: 'Education',
    text:
      'Student, campus, and advancement platforms for modern institutions that need connected services, clearer engagement data, and durable administrative workflows.',
    image:
      'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=900&q=80',
    alt: 'Lecture hall for higher education programs',
    ratio: 'l',
  },
]

export default function IndustriesServe() {
  const sectionRef = useRef(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return

    const cards = gsap.utils.toArray('.industries-serve__card', section)

    const ctx = gsap.context(() => {
      // Top-to-down only (once). Intro + footer stay static.
      cards.forEach((card, index) => {
        const media = card.querySelector('.industries-serve__card-media')
        const image = card.querySelector('.industries-serve__card-image')
        const bodyBits = gsap.utils.toArray(
          '.industries-serve__card-title, .industries-serve__card-text',
          card,
        )
        const tilt = index % 2 === 0 ? -4.2 : 3.6
        const rise = 56 + (index % 3) * 14

        gsap.set(card, {
          autoAlpha: 0,
          y: rise,
          rotate: tilt,
          scale: 0.9,
          transformOrigin: '50% 85%',
        })
        if (media) {
          gsap.set(media, {
            clipPath: 'inset(14% 10% 18% 10% round 0.85rem)',
          })
        }
        if (image) gsap.set(image, { scale: 1.28, transformOrigin: '50% 40%' })
        if (bodyBits.length) gsap.set(bodyBits, { autoAlpha: 0, y: 16 })

        const pinTl = gsap.timeline({
          scrollTrigger: {
            trigger: card,
            start: 'top 90%',
            once: true,
          },
          defaults: { ease: 'power3.out' },
        })

        pinTl
          .to(card, {
            autoAlpha: 1,
            y: 0,
            rotate: 0,
            scale: 1,
            duration: 0.95,
            ease: 'power4.out',
          })
          .to(
            media,
            {
              clipPath: 'inset(0% 0% 0% 0% round 0.85rem)',
              duration: 1.05,
              ease: 'power3.inOut',
            },
            0.05,
          )
          .to(
            image,
            {
              scale: 1,
              duration: 1.25,
              ease: 'power2.out',
              onComplete: () => {
                gsap.set(image, { clearProps: 'transform' })
              },
            },
            0,
          )
          .to(
            bodyBits,
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.55,
              stagger: 0.08,
              ease: 'power2.out',
            },
            0.45,
          )
      })
    }, section)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="industries-serve"
      id="industries-serve"
      aria-labelledby="industries-serve-heading"
    >
      <div className="industries-serve__inner">
        <div className="industries-serve__heading">
          <p className="industries-serve__eyebrow">Sectors</p>
          <h2 id="industries-serve-heading" className="industries-serve__title">
            Enterprise Credibility Across Sectors We Know
          </h2>
        </div>

        <div className="industries-serve__copy">
          <p className="industries-serve__lead">
            Bladefin Technologies partners with manufacturing, distribution, financial
            services, and professional services organizations that need Dynamics 365,
            Salesforce, cloud, and AI delivered with enterprise seriousness.
          </p>
          <p className="industries-serve__lead">
            We work alongside operations, finance, and customer teams to design platforms
            people actually use — cleaner data, stronger process control, and delivery that
            holds up in regulated, multi-site, and high-volume environments long after
            go-live.
          </p>
        </div>
      </div>

      <div className="industries-serve__board" aria-label="Industries">
        {industries.map((item, index) => (
          <article
            key={item.id}
            id={item.id}
            className={`industries-serve__card industries-serve__card--${item.ratio}`}
          >
            <div className="industries-serve__card-media">
              <img
                className="industries-serve__card-image"
                src={item.image}
                alt={item.alt}
                loading={index < 4 ? 'eager' : 'lazy'}
              />
            </div>
            <div className="industries-serve__card-body">
              <h3 className="industries-serve__card-title">{item.title}</h3>
              <p className="industries-serve__card-text">{item.text}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="industries-serve__footer">
        <p className="industries-serve__footer-text">
          Whether you are modernizing ERP on the shop floor, unifying commerce across
          channels, or hardening CRM for regulated teams, Bladefin brings the same
          advise-and-build discipline so industry platforms deliver lasting outcomes.
        </p>

        <div className="industries-serve__footer-aside">
          <p className="industries-serve__footer-note">
            Every sector has different pressure points, but the delivery standard stays
            the same. We assess current systems, design the target operating model, and
            implement Dynamics 365, Salesforce, cloud, and AI with clear ownership from
            discovery through go-live. Integrations, data quality, and adoption planning
            are built into the program, not treated as afterthoughts. That is how plants,
            warehouses, care teams, and service firms get platforms that keep creating
            measurable value after launch.
          </p>
          <Link className="industries-serve__cta" href="/contact">
            <span>Talk to us</span>
            <span className="industries-serve__cta-icon" aria-hidden="true">
              <span className="industries-serve__cta-arrow">→</span>
            </span>
          </Link>
        </div>
      </div>
    </section>
  )
}
