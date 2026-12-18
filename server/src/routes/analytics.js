import { Router } from 'express'
import { prisma } from '../db.js'
import { authMiddleware } from '../middleware/auth.js'
import { hasFacilityAccess } from '../tenantAccess.js'

const router = Router()

async function ensureAnalyticsAccess(req, res) {
  const allowed = await hasFacilityAccess(prisma, req.user, req.params.facilityId, 'analytics_read')
  if (!allowed) {
    res.status(404).json({ success: false, error: 'Facility not found.', code: 404 })
    return false
  }
  return true
}

router.get('/occupancy/:facilityId', authMiddleware, async (req, res, next) => {
  try {
    if (!(await ensureAnalyticsAccess(req, res))) return
    const { facilityId } = req.params
    const zones = await prisma.zone.findMany({
      where: { facilityId },
      include: { slots: true },
      orderBy: { code: 'asc' }
    })

    const allSlots = zones.flatMap((z) => z.slots)
    const occupied = allSlots.filter((s) => s.status === 'OCCUPIED').length
    const reserved = allSlots.filter((s) => s.status === 'RESERVED').length
    const available = allSlots.filter((s) => s.status === 'AVAILABLE').length
    const maintenance = allSlots.filter((s) => s.status === 'MAINTENANCE').length
    const total = allSlots.length || 1

    const zoneBreakdown = zones.map((z) => {
      const zOcc = z.slots.filter((s) => s.status === 'OCCUPIED').length
      const zRes = z.slots.filter((s) => s.status === 'RESERVED').length
      const zAvail = z.slots.filter((s) => s.status === 'AVAILABLE').length
      const zTotal = z.slots.length || 1
      return {
        id: z.id,
        code: z.code,
        name: z.name,
        ratePerHour: z.ratePerHour,
        total: z.slots.length,
        occupied: zOcc,
        reserved: zRes,
        available: zAvail,
        utilizationPct: Math.round(((zOcc + zRes) / zTotal) * 100)
      }
    })

    const baseRate = Math.round(((occupied + reserved) / total) * 100)
    const hourlyCurve = [
      { hour: '06:00', occupancyPct: Math.max(12, Math.round(baseRate * 0.45)) },
      { hour: '08:00', occupancyPct: Math.max(25, Math.round(baseRate * 0.85)) },
      { hour: '10:00', occupancyPct: Math.min(96, Math.max(40, Math.round(baseRate * 1.25))) },
      { hour: '12:00', occupancyPct: Math.min(98, Math.max(48, Math.round(baseRate * 1.4))) },
      { hour: '14:00', occupancyPct: Math.min(95, Math.max(42, Math.round(baseRate * 1.3))) },
      { hour: '16:00', occupancyPct: Math.min(94, Math.max(38, Math.round(baseRate * 1.2))) },
      { hour: '18:00', occupancyPct: Math.min(98, Math.max(50, Math.round(baseRate * 1.45))) },
      { hour: '20:00', occupancyPct: Math.max(28, Math.round(baseRate * 0.9)) },
      { hour: '22:00', occupancyPct: Math.max(15, Math.round(baseRate * 0.5)) }
    ]

    res.json({
      success: true,
      data: {
        summary: {
          total: allSlots.length,
          occupied,
          reserved,
          available,
          maintenance,
          occupancyPct: baseRate
        },
        zones: zoneBreakdown,
        hourlyCurve
      }
    })
  } catch (error) {
    next(error)
  }
})

router.get('/revenue/:facilityId', authMiddleware, async (req, res, next) => {
  try {
    if (!(await ensureAnalyticsAccess(req, res))) return
    const { facilityId } = req.params
    const [zones, reservations] = await Promise.all([
      prisma.zone.findMany({ where: { facilityId }, include: { slots: true }, orderBy: { code: 'asc' } }),
      prisma.reservation.findMany({
        where: { slot: { zone: { facilityId } } },
        include: { slot: { include: { zone: true } } },
        orderBy: { createdAt: 'desc' }
      })
    ])

    const validReservations = reservations.filter((r) => r.status !== 'CANCELLED')
    const totalRevenue = validReservations.reduce((sum, r) => sum + (r.totalAmount || 0), 0)
    const activeRevenue = validReservations.filter((r) => r.status === 'ACTIVE').reduce((sum, r) => sum + (r.totalAmount || 0), 0)
    const avgTicket = validReservations.length ? Math.round(totalRevenue / validReservations.length) : 0
    const avgDurationHours = validReservations.length
      ? Number((validReservations.reduce((sum, r) => sum + (r.durationHours || 0), 0) / validReservations.length).toFixed(1))
      : 0

    const byMethod = validReservations.reduce((acc, r) => {
      const m = r.paymentMethod || 'UPI'
      acc[m] = (acc[m] || 0) + (r.totalAmount || 0)
      return acc
    }, {})

    const byZone = zones.map((z) => {
      const zRes = validReservations.filter((r) => r.slot?.zoneId === z.id)
      const zRev = zRes.reduce((sum, r) => sum + (r.totalAmount || 0), 0)
      return {
        zoneId: z.id,
        code: z.code,
        name: z.name,
        ratePerHour: z.ratePerHour,
        slotCount: z.slots.length,
        bookingCount: zRes.length,
        revenue: zRev
      }
    })

    res.json({
      success: true,
      data: {
        totalRevenue,
        activeRevenue,
        avgTicket,
        avgDurationHours,
        bookingCount: validReservations.length,
        byMethod,
        byZone
      }
    })
  } catch (error) {
    next(error)
  }
})

router.get('/environmental/:facilityId', authMiddleware, async (req, res, next) => {
  try {
    if (!(await ensureAnalyticsAccess(req, res))) return
    const { facilityId } = req.params
    const [reservationsCount, activeSlots, evSlots] = await Promise.all([
      prisma.reservation.count({ where: { slot: { zone: { facilityId } }, status: { not: 'CANCELLED' } } }),
      prisma.parkingSlot.count({ where: { zone: { facilityId }, status: { in: ['OCCUPIED', 'RESERVED'] } } }),
      prisma.parkingSlot.count({ where: { zone: { facilityId }, slotType: 'EV' } })
    ])

    // Standard urban cruising reduction estimate: ~4.2 min & ~0.38 kg CO2 saved per guided session
    const guidedSessions = Math.max(reservationsCount + activeSlots * 3, 12)
    const co2SavedKg = Number((guidedSessions * 0.38).toFixed(1))
    const fuelSavedLiters = Number((guidedSessions * 0.16).toFixed(1))
    const searchMinutesSaved = Math.round(guidedSessions * 4.2)

    res.json({
      success: true,
      data: {
        guidedSessions,
        co2SavedKg,
        fuelSavedLiters,
        searchMinutesSaved,
        evBayCount: evSlots
      }
    })
  } catch (error) {
    next(error)
  }
})

router.get('/dashboard/:facilityId', authMiddleware, async (req, res, next) => {
  try {
    if (!(await ensureAnalyticsAccess(req, res))) return
    const { facilityId } = req.params
    const [devices, unresolvedAlerts, openDiscrepancies] = await Promise.all([
      prisma.device.findMany({ where: { facilityId } }),
      prisma.alert.count({ where: { facilityId, isResolved: false } }),
      prisma.discrepancy.count({ where: { facilityId, status: 'OPEN' } })
    ])
    res.json({
      success: true,
      data: {
        onlineDevices: devices.filter((d) => d.status === 'ONLINE').length,
        totalDevices: devices.length,
        unresolvedAlerts,
        openDiscrepancies
      }
    })
  } catch (error) {
    next(error)
  }
})

export default router
