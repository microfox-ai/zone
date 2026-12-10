'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import type { PublicArtist } from '@/lib/zone/types';
import { Wordmark } from './wordmark';

const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", var(--font-geist-sans), "Helvetica Neue", Arial, sans-serif';

const fadeInUp = {
  initial: { opacity: 0, y: 40 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
};
const staggerContainer = { animate: { transition: { staggerChildren: 0.15 } } };

/**
 * The About page: the About Us section of the earlier homepage, kept as it was (its picture, words,
 * colours and motion), under the site's header.
 */
export function ZoneAbout({ name, logo }: { name?: string; logo?: PublicArtist['logo'] }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden bg-[#080808] font-sans text-[#d1d1d1] selection:bg-[#e50914] selection:text-white">
      <style>{'html,body{background:#080808}'}</style>

      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.08] bg-black/45 text-white backdrop-blur-2xl backdrop-saturate-[1.8]" style={{ fontFamily: FONT }}>
        <div className="flex h-14 items-center justify-between gap-3 px-4 md:px-6">
          <Link href="/" className="flex w-fit min-w-0 items-center gap-2 rounded-md text-[17px] font-semibold tracking-[-0.01em] outline-none focus-visible:ring-2 focus-visible:ring-white/60">
            <Wordmark name={name} logo={logo} />
          </Link>
          <Link href="/" className="flex h-9 shrink-0 items-center rounded-full bg-white/[0.08] px-3.5 text-[14px] font-medium text-white outline-none ring-1 ring-inset ring-white/[0.08] transition-colors hover:bg-white/[0.14] focus-visible:ring-2 focus-visible:ring-white/60">
            All tracks
          </Link>
        </div>
      </header>

      <section id="about" className="flex flex-1 items-center py-24 md:py-32">
        <div className="container mx-auto px-6">
          <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2 lg:gap-20">
            <motion.div
              className="group relative aspect-square overflow-hidden rounded-xl border-2 border-[#1a1a1a] bg-[#050505] md:aspect-auto md:h-full md:min-h-[400px]"
              whileInView={{ opacity: 1, x: 0 }}
              initial={{ opacity: 0, x: -40 }}
              whileHover={{ transition: { duration: 0.3 } }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="pointer-events-none absolute inset-0 z-10 rounded-xl border-2 border-transparent transition-colors duration-500 group-hover:border-[#e50914]/40" />
              <Image
                src="/images/profile.heic"
                alt="GETINTO.ZONE studio — Subhakar Tikkireddy"
                fill
                priority
                className="scale-100 object-cover object-center grayscale transition-all duration-700 group-hover:scale-105 group-hover:grayscale-0"
                sizes="(max-width: 768px) 100vw, 50vw"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-8 text-left">
                <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#e50914] drop-shadow-md">Lyricist, Composer & Music Producer</p>
                <p className="text-3xl font-black uppercase tracking-tighter text-white drop-shadow-lg transition-colors duration-300 group-hover:text-[#e50914] md:text-4xl">Subhakar Tikkireddy</p>
              </div>
            </motion.div>

            <motion.div className="flex flex-col justify-center space-y-8" whileInView="animate" initial="initial" viewport={{ once: true, amount: 0.3 }} variants={staggerContainer}>
              <div>
                <motion.h1 variants={fadeInUp} className="mb-4 text-3xl font-extrabold uppercase tracking-wider text-white md:text-5xl">
                  About Us
                </motion.h1>
                <motion.div variants={fadeInUp} className="h-1 w-12 bg-[#e50914]" />
              </div>

              <motion.p className="text-lg leading-relaxed text-gray-300" variants={fadeInUp}>
                &apos;Zone Music&apos; is a professional music production studio where original music is created in-house. &apos;Get into Zone&apos;, &apos;Rakahbus&apos;, &apos;Super Mel&apos;, &apos;Blade & Choir&apos;, &apos;Matreya&apos; are the key artist stage names we use to release & distribute our tracks & scores.
              </motion.p>

              <motion.p className="text-base leading-relaxed text-gray-400" variants={fadeInUp}>
                Spearheaded by <span className="inline-block cursor-default border-b-2 border-transparent font-semibold text-white transition-colors duration-300 hover:border-[#e50914] hover:text-[#e50914]">Subhakar Tikkireddy</span>, our tracks are written, composed, and primarily directed by him, with a little bit help of our other team memebers. The entire studio operation is run and maintained by him. All music, sound design, and adaptive audio under the above artist names is created and released exclusively by him.
              </motion.p>

              <motion.div variants={fadeInUp} className="pt-4" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <a href="mailto:contact@getinto.zone" className="inline-block rounded border border-[#333] px-8 py-3 text-xs font-bold uppercase tracking-widest text-white transition-all duration-300 hover:border-[#e50914] hover:bg-[#e50914] hover:shadow-[0_0_20px_rgba(229,9,20,0.3)]">
                  Contact Studio
                </a>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#1a1a1a] bg-[#020202] py-8 text-xs text-gray-500">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-6 md:flex-row">
          <p className="font-bold uppercase tracking-widest text-gray-400">© {new Date().getFullYear()} Zone Music</p>
          <p className="max-w-md text-center text-[11px] text-gray-600 md:text-right">Music Studio of Subhakar Tikkireddy. All original compositions and sound design generated and produced within this studio.</p>
        </div>
      </footer>
    </div>
  );
}
