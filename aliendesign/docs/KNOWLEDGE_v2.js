// KNOWLEDGE_v2.js — full stem cell research knowledge
// Run: node alien_brain.js   (see Part 3 for the master file)

const KNOWLEDGE = {
  // ============ FOUNDATION ============
  stem_what: {
    answer: "Stem cells are undifferentiated cells capable of self-renewal (making copies of themselves) and differentiation (becoming specialized cell types). They are the body's repair kit — the raw material every tissue is built from and rebuilt with.",
    branches: []
  },

  stem_potency: {
    answer: "Potency is a stem cell's range of possible fates: TOTIPOTENT (can form an entire organism + placenta, e.g. zygote/early blastomeres), PLURIPOTENT (all three germ layers — ectoderm, mesoderm, endoderm — e.g. embryonic stem cells, iPSCs), MULTIPOTENT (several cell types within one lineage, e.g. hematopoietic stem cells → all blood cells), UNIPOTENT (one cell type only, e.g. skin stem cells)."
  },

  stem_types: {
    answer: "Main types: 1) EMBRYONIC stem cells (ESCs) — pluripotent, from the inner cell mass of a blastocyst; 2) ADULT/SOMATIC stem cells — tissue-specific and multipotent (hematopoietic, mesenchymal, neural, intestinal, skin); 3) INDUCED PLURIPOTENT stem cells (iPSCs) — adult cells reprogrammed back to pluripotency; 4) fetal stem cells; 5) cancer stem cells."
  },

  stem_ipsc: {
    answer: "iPSCs are created by reprogramming adult somatic cells using the Yamanaka factors — Oct4, Sox2, Klf4, c-Myc (Yamanaka & Takahashi, 2006; Nobel Prize 2012). They behave like ESCs but avoid destroying embryos — a patient's own cells can be reprogrammed, making them ideal for autologous (no-rejection) therapy and disease modeling."
  },

  stem_esc: {
    answer: "Embryonic stem cells come from the inner cell mass (ICM) of a ~5-day-old blastocyst. They are pluripotent: they can form every cell type of the body but not the placenta. They are the gold standard for pluripotency research but carry ethical weight because derivation destroys the embryo."
  },

  stem_hematopoietic: {
    answer: "Hematopoietic stem cells (HSCs) live in bone marrow and give rise to ALL blood and immune cells (red cells, platelets, lymphocytes). Bone marrow/HSC transplant is the oldest and most established stem cell therapy — used to treat leukemia, lymphoma, and immune disorders."
  },

  stem_mesenchymal: {
    answer: "Mesenchymal stem/stromal cells (MSCs) are multipotent adult cells found in bone marrow, fat, and umbilical tissue. They differentiate into bone, cartilage, fat, and muscle, and secrete anti-inflammatory factors — making them a leading candidate for tissue repair and immunomodulation."
  },

  // ============ MECHANISMS ============
  stem_process: {
    answer: "Core process: ISOLATION → CULTURE → SELF-RENEWAL → DIFFERENTIATION → APPLICATION. Stem cells self-renew (divide to maintain the pool) and differentiate (commit to a lineage) in response to niche signals, growth factors, and epigenetic cues."
  },

  stem_selfrenewal: {
    answer: "Self-renewal is a stem cell dividing to produce more stem cells, keeping the pool alive. It happens via SYMMETRIC division (two stem cells → expand the pool) or ASYMMETRIC division (one stem cell + one committed daughter → maintain pool AND produce new tissue). Balancing these two is how the system grows without exhausting itself."
  },

  stem_niche: {
    answer: "The niche is the specialized microenvironment (cells, matrix, signals) that surrounds and regulates a stem cell. It decides whether a stem cell self-renews, stays quiescent (dormant), or differentiates. Remove the niche and the stem cell loses its identity — the niche is the stem cell's HOME."
  },

  stem_quiescence: {
    answer: "Quiescence is a reversible dormant state. Most adult stem cells (like HSCs) sit quiescent most of the time, waking only when the tissue needs repair. This protects them from exhausting or accumulating damage — dormancy is a survival strategy, not inactivity."
  },

  stem_signaling: {
    answer: "Key signaling pathways control stem cell fate: WNT (self-renewal and proliferation), NOTCH (cell-fate decisions via cell-cell contact), HEDGEHOG (patterning and regeneration), BMP/TGF-β (differentiation and quiescence), JAK-STAT (response to injury). These signals are how the body tells a stem cell what to become."
  },

  stem_epigenetics: {
    answer: "Epigenetics — DNA methylation, histone modification, chromatin state — determines which genes a stem cell can access. This is how a pluripotent cell 'remembers' it can become anything, and how a differentiated cell locks in its identity. Reprogramming works by erasing and rewriting this epigenetic landscape."
  },

  stem_terms: {
    answer: "Key terms: totipotent, pluripotent, multipotent, unipotent, blastocyst, inner cell mass, self-renewal, differentiation, asymmetric division, niche, quiescence, lineage commitment, organoid, Yamanaka factors, iPSC, HSC, MSC, HLA, GMP, teratoma."
  },

  // ============ APPLICATIONS ============
  stem_use: {
    answer: "Applications: 1) REGENERATIVE MEDICINE — bone marrow transplant (established), cardiac repair, neural repair (Parkinson's, spinal cord), pancreatic islet cells (diabetes), retinal pigment epithelium (macular degeneration); 2) DISEASE MODELING — iPSC-derived cells model genetic disease in a dish; 3) DRUG TESTING — patient-specific cells screen drug safety and efficacy; 4) ORGANOIDS — miniature 3D organs for research and transplant."
  },

  stem_organoids: {
    answer: "Organoids are miniature, self-organizing 3D versions of organs (brain, gut, liver, retina, kidney) grown from stem cells. They replicate real tissue structure and function, enabling drug testing, disease modeling, and — someday — transplant-grade organs."
  },

  stem_transplant: {
    answer: "Therapy delivery: AUTOLOGOUS (patient's own cells — no immune rejection) vs ALLOGENEIC (donor cells — requires HLA matching and immunosuppression). A major challenge is immune rejection, which is why iPSC-derived autologous cells are so promising."
  },

  stem_clinical: {
    answer: "Current clinical reality: bone marrow/HSC transplant is the ONLY stem cell therapy in routine worldwide use. iPSC-based trials (retinal degeneration in Japan, Parkinson's, diabetes) are underway but not yet standard. The gap between lab promise and clinic is real — safety, scalability, and consistency are the hurdles."
  },

  stem_risk: {
    answer: "Risks & safeguards: pluripotent cells can form TERATOMAS (tumors) if they escape differentiation — so you must fully differentiate before transplant. Immune rejection, genetic instability over long culture, and contamination are the other key dangers. That's why GMP (good manufacturing practice) and rigorous quality control are non-negotiable."
  },

  // ============ CARE ============
  stem_care: {
    answer: "Care protocols: strict sterile technique, defined culture media, validated differentiation protocols, passage limits to prevent genetic drift, mycoplasma/contamination screening, cryopreservation (freeze) for long-term storage, and meticulous documentation — a contaminated or drifted line is a dead line."
  },

  stem_ethics: {
    answer: "Ethics: ESC research requires destroying a blastocyst, which sparked the central ethical debate. iPSCs sidestep this by reprogramming adult cells, but raise their own questions (consent, commercialization, 'designer' use). The field runs on strict oversight and informed consent."
  },

  // ============ FRONTIER ============
  stem_frontier: {
    answer: "The frontier: direct in-vivo reprogramming (converting cells inside the body), organoid-grown transplant organs, CRISPR gene editing combined with iPSCs, universal donor cells (HLA-engineered to avoid rejection), and aging/regeneration research — learning why some animals regrow limbs and whether humans can be nudged closer."
  }
};

let knowledgeBackup = null;

function cloneKnowledge(value) {
  return JSON.parse(JSON.stringify(value));
}

const STEM = {
  grow(knowledge, question) {
    if (!knowledge || typeof knowledge !== 'object' || Array.isArray(knowledge)) {
      throw new TypeError('Knowledge must be an object.');
    }
    if (typeof question !== 'string' || !question.trim()) {
      throw new TypeError('Question must be a non-empty string.');
    }

    const terms = question.toLowerCase().match(/[a-z0-9]+/g) || [];
    let bestMatch = null;
    let bestScore = 0;

    for (const [key, entry] of Object.entries(knowledge)) {
      if (!entry || typeof entry.answer !== 'string') continue;
      const keyText = key.toLowerCase();
      const answerText = entry.answer.toLowerCase();
      const score = terms.reduce((total, term) =>
        total + (keyText.includes(term) ? 4 : 0) + (answerText.includes(term) ? 1 : 0), 0);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = { key, ...entry };
      }
    }

    return bestMatch;
  }
};

function backup(knowledge) {
  if (!knowledge || typeof knowledge !== 'object' || Array.isArray(knowledge)) {
    throw new TypeError('Knowledge to back up must be an object.');
  }
  knowledgeBackup = cloneKnowledge(knowledge);
  return cloneKnowledge(knowledgeBackup);
}

function selfHeal(knowledge) {
  if (!knowledge || typeof knowledge !== 'object' || Array.isArray(knowledge)) {
    throw new TypeError('Knowledge to repair must be an object.');
  }
  if (!knowledgeBackup) {
    throw new Error('No knowledge backup exists. Call backup(KNOWLEDGE) first.');
  }

  const restored = [];
  const allKeys = new Set([...Object.keys(knowledge), ...Object.keys(knowledgeBackup)]);

  for (const key of allKeys) {
    let unchanged = false;
    try {
      unchanged = JSON.stringify(knowledge[key]) === JSON.stringify(knowledgeBackup[key]);
    } catch {
      unchanged = false;
    }
    if (!unchanged) restored.push(key);
  }

  Object.keys(knowledge).forEach(key => delete knowledge[key]);
  Object.entries(cloneKnowledge(knowledgeBackup)).forEach(([key, value]) => {
    Object.defineProperty(knowledge, key, {
      configurable: true,
      enumerable: true,
      writable: true,
      value
    });
  });

  return { repaired: restored.length > 0, restored };
}

if (typeof module !== 'undefined' && module.exports) {
  Object.defineProperties(KNOWLEDGE, {
    KNOWLEDGE: { value: KNOWLEDGE },
    STEM: { value: STEM },
    backup: { value: backup },
    selfHeal: { value: selfHeal }
  });
  module.exports = KNOWLEDGE;
}
