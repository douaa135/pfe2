'use strict';

/**
 * ============================================================
 * planning.routes.js — Routes Planification & Blackouts
 * ============================================================
 * Montage dans app.js :
 *   app.use('/api/planning', planningRoutes);
 *
 * CALENDRIER (lecture)
 *   GET /api/planning/semaine?date=2025-05-12
 *   GET /api/planning/mois?annee=2025&mois=6
 *   GET /api/planning/semestre?annee=2025&semestre=1
 *   GET /api/planning/calendrier?date_debut=...&date_fin=...
 *   GET /api/planning/conflits?date_debut=...&date_fin=...
 *
 * VALIDATION
 *   POST /api/planning/valider-date   { date_debut, date_fin? }
 *
 * BLACKOUTS (admin uniquement pour écriture)
 *   GET    /api/planning/blackouts
 *   GET    /api/planning/blackouts/:id_blackout
 *   POST   /api/planning/blackouts           → ADMIN
 *   PUT    /api/planning/blackouts/:id        → ADMIN
 *   DELETE /api/planning/blackouts/:id        → ADMIN (soft)
 *
 * PERMISSIONS :
 *   Lecture calendrier  → changement:read (tout rôle connecté)
 *   Lecture blackouts   → changement:read
 *   Écriture blackouts  → system:config (ADMIN)
 * ============================================================
 */

const express = require('express');
const router  = express.Router();

const ctrl                = require('../controllers/planning.controller');
const { authenticateJWT } = require('../middlewares/auth.middleware');
const { checkPermission, checkRole } = require('../middlewares/rbac.middleware');

// ── CALENDRIER ───────────────────────────────────────────────

router.get(
  '/semaine',
  authenticateJWT,
  checkPermission('changement:read'),
  ctrl.getVueSemaine
);

router.get(
  '/mois',
  authenticateJWT,
  checkPermission('changement:read'),
  ctrl.getVueMois
);

router.get(
  '/semestre',
  authenticateJWT,
  checkPermission('changement:read'),
  ctrl.getVueSemestre
);

router.get(
  '/calendrier',
  authenticateJWT,
  checkPermission('changement:read'),
  ctrl.getCalendrier
);

router.get(
  '/conflits',
  authenticateJWT,
  checkPermission('changement:read'),
  ctrl.getConflits
);

// ── VALIDATION DATE ──────────────────────────────────────────

router.post(
  '/valider-date',
  authenticateJWT,
  checkPermission('changement:plan'),
  ctrl.validerDate
);

// ── BLACKOUTS — lecture ───────────────────────────────────────

router.get(
  '/blackouts',
  authenticateJWT,
  checkPermission('changement:read'),
  ctrl.getAllBlackouts
);

router.get(
  '/blackouts/:id_blackout',
  authenticateJWT,
  checkPermission('changement:read'),
  ctrl.getBlackoutById
);

// ── BLACKOUTS — écriture (ADMIN) ──────────────────────────────

router.post(
  '/blackouts',
  authenticateJWT,
  checkPermission('system:config'),
  ctrl.createBlackout
);

router.put(
  '/blackouts/:id_blackout',
  authenticateJWT,
  checkPermission('system:config'),
  ctrl.updateBlackout
);

router.delete(
  '/blackouts/:id_blackout',
  authenticateJWT,
  checkPermission('system:config'),
  ctrl.deleteBlackout
);

module.exports = router;