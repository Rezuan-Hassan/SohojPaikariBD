# Sohoj Paikari BD — AI-Powered B2B Wholesale & Micro-Credit Bridge

[![License: MIT](https://img.shields.io/badge/License-MIT-059669.svg)](./LICENSE)
[![Track: FMCG & Retail](https://img.shields.io/badge/AETHERMIND%202026-FMCG%20%26%20Retail-111827.svg)](#)
[![UN SDG 8.3](https://img.shields.io/badge/UN%20SDG-8.3%20Decent%20Work%20%26%20SME%20Credit-059669.svg)](#the-problem--social-impact-un-sdg-83)
[![Round 1 UI Mockup](https://img.shields.io/badge/AETHERMIND-Round%201%20Static%20UI-10B981.svg)](#round-1-compliance-notice)

> **Round 1 Compliance Notice:** In compliance with **AETHERMIND 2026 Rule 3.2**, this repository contains strictly the **static Round 1 frontend UI mockup and documentation** (no backend, database, or live AI code). All AI flows are simulated on the client for UI demonstration; full backend and AI integration will be implemented during Round 2 (Dec 11–20).

An executive-grade B2B wholesale supply chain and micro-credit platform connecting Bangladeshi **Aratdars (Wholesalers)** and **Dokandars (Micro-Retailers)** with zero middleman markup, multimodal Bangla order capture, and dynamic credit underwriting.

---

## Project Links

- **Live Prototype:** https://sohoj-paikari-bd.vercel.app/
- **Video Pitch:** Uploading for Dec 5 submission
- **Pitch Deck (PDF):** Uploading for Dec 5 submission

---

## The Problem & Social Impact (UN SDG 8.3)

Bangladesh's neighborhood *mudir dokans* (micro-retailers) account for over 90% of FMCG distribution, yet face three structural bottlenecks:
1. **Middleman Price Opacity:** Multi-layered brokers inflate staple prices (rice, soybean oil, sugar, lentils) by 5%–12%, squeezing small shopkeepers' net margins.
2. **Manual *Chirkut* & *Khata* Errors:** Orders arrive as handwritten Bangla slips (*chirkut*), Banglish texts, or voice notes, causing manual entry mistakes and inventory mismatches.
3. **Lack of Formal Credit Access:** Without digitized transaction histories, micro-retailers cannot access formal working-capital loans and rely on informal *baki* or high-interest lenders.

**Sohoj Paikari BD** directly advances **UN SDG Target 8.3** (formalization and growth of micro-, small-, and medium-sized enterprises through access to financial services) by turning every digital wholesale order and timely *baki* repayment into a verifiable **Digital Credit Passport (300–850)** that unlocks 9% p.a. working-capital micro-loans.

---

## Core Features Overview

- **Simulated AI Chirkut & Bangla Voice-to-Order:** Upload handwritten *chirkut* photos, speak in Bangla (`bn-BD`), or type Banglish/Bangla text; deterministic client-side matching extracts SKUs, quantities, and tier savings in one click.
- **Closed-Loop Wholesaler-to-Retailer Sync:** Orders placed in the Retailer Portal appear live in the Wholesaler's Incoming Orders queue with 1-click **Approve & Dispatch**, updating warehouse stock and ledgers instantaneously.
- **Digital Credit Passport & Micro-Loan Underwriting:** Dynamic 300–850 credit scoring that boosts on every *baki* repayment and unlocks instant working-capital micro-loans credited directly to the shopkeeper's inventory wallet.
- **Community Bulk Pool ("Ekshathe Kino"):** Neighborhood group buying that lets nearby *dokandars* pool orders to unlock Tier-3 wholesale rates (`৳3,200/bosta`).
- **Printable Digital Chalan with Verification QR:** Authentic Bangladeshi B2B invoice modal with deterministic SVG QR verification, `Print / Save PDF`, and 1-click WhatsApp sharing.
- **Restock Radar & 1-Click Bangla WhatsApp Reminders:** Dynamic low-stock insight bullets plus culturally respectful Bangla SMS/WhatsApp *baki* reminders via `wa.me`.
- **Bilingual `EN | বাংলা` Toggle & Mobile Preview:** Instant UI language switching and a smartphone frame preview for the Retailer Portal.

---

## System Architecture (Round 1 Static UI Mockup)

```text
+-------------------------------------------------------------------+
|                  React 19 + Vite + Tailwind CSS                   |
|                  (Static Frontend UI Mockup)                      |
|                                                                   |
|  - Wholesaler (Aratdar) & Retailer (Dokandar) Views               |
|  - Deterministic Client-Side AI Flow Simulations (src/config/ai)  |
|  - Browser localStorage Demo State (sohoj_paikari_bd_v2)          |
+-------------------------------------------------------------------+
```

### Planned Round 2 Architecture (Dec 11–20)

> *Documentation only — none of the backend or live AI components below exist in this Round 1 repository yet.*

- **Backend & Database:** Supabase (PostgreSQL + Row-Level Security) for live multi-tenant inventory, *baki* ledgers, and real-time order sync.
- **Live AI Proxy:** Secure Vercel Serverless Function (`/api/gemini`) powered by Gemini 3.5 Flash for real handwritten Bangla *chirkut* OCR, voice order parsing, and credit risk summaries.
- **Messaging & Auth:** Phone OTP authentication for shopkeepers and automated WhatsApp Business API notifications.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, `lucide-react` |
| **UI Simulations** | Deterministic client-side Bangla/Banglish keyword & inventory mockups (`src/config/ai.ts`) |
| **Voice Input** | Browser Web Speech API (`bn-BD` with `en-US` fallback) |
| **Persistence** | Browser `localStorage` (`sohoj_paikari_bd_v2`) with Demo Reset |

---

## Quick Start & Local Setup

### 1. Clone & Install
```bash
git clone https://github.com/Rezuan-Hassan/SohojPaikariBD.git
cd SohojPaikariBD
npm install
```

### 2. Run Locally
```bash
npm run dev
```

### 3. Production Build
```bash
npm run build
```

---

### AI & Tooling Disclosures (Rule 7.2 Compliance)

In accordance with **AETHERMIND 2026 Rule 7.2**, we transparently disclose the AI tools and open-source frameworks used during the preparation of this Round 1 submission:

- **AI Assistance:** Google Gemini was used for code logic assistance, UI/UX ideation, and copy/asset generation during prototyping.
- **Core Frameworks & Tooling:** Built with React, TypeScript, Vite, Tailwind CSS, and Lucide React. All Round 1 AI interactions in this repository are deterministic client-side UI simulations with no live AI SDKs or external API calls.

---

## Team & License

- **Team Name:** Straw Hat (Daffodil International University)
- **Members:** Rezuan Hassan, M.D Sabbir Ahmed, Md. Khalid Hasan Rahat, Taharat Hasan Manshif

Built for **AETHERMIND 2026 (FMCG & Retail Track)**. Licensed under the [MIT License](./LICENSE).
