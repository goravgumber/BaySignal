export async function bootstrapInitialWorkspace(prisma) {
  const facilityCount = await prisma.facility.count()
  if (facilityCount === 0) {
    const org = await prisma.organization.upsert({
      where: { slug: 'baysignal-ops' },
      update: {},
      create: {
        name: 'BaySignal Ops',
        slug: 'baysignal-ops'
      }
    })

    const facility = await prisma.facility.create({
      data: {
        name: 'BaySignal Hub — Jaipur',
        address: 'MI Road, Jaipur',
        city: 'Jaipur',
        totalSlots: 16,
        allowPublicReservations: true,
        lat: 26.9124,
        lng: 75.7873,
        organizationId: org.id
      }
    })

    const zoneA = await prisma.zone.create({
      data: {
        facilityId: facility.id,
        name: 'Zone A · Main Deck',
        code: 'A',
        capacity: 10,
        ratePerHour: 30
      }
    })

    const zoneB = await prisma.zone.create({
      data: {
        facilityId: facility.id,
        name: 'Zone B · EV & Priority',
        code: 'B',
        capacity: 6,
        ratePerHour: 50
      }
    })

    const slots = [
      { zoneId: zoneA.id, slotCode: 'A-01', status: 'AVAILABLE', slotType: 'STANDARD' },
      { zoneId: zoneA.id, slotCode: 'A-02', status: 'OCCUPIED', slotType: 'STANDARD' },
      { zoneId: zoneA.id, slotCode: 'A-03', status: 'AVAILABLE', slotType: 'STANDARD' },
      { zoneId: zoneA.id, slotCode: 'A-04', status: 'RESERVED', slotType: 'STANDARD' },
      { zoneId: zoneA.id, slotCode: 'A-05', status: 'OCCUPIED', slotType: 'STANDARD' },
      { zoneId: zoneA.id, slotCode: 'A-06', status: 'AVAILABLE', slotType: 'STANDARD' },
      { zoneId: zoneA.id, slotCode: 'A-07', status: 'AVAILABLE', slotType: 'STANDARD' },
      { zoneId: zoneA.id, slotCode: 'A-08', status: 'OCCUPIED', slotType: 'STANDARD' },
      { zoneId: zoneA.id, slotCode: 'A-09', status: 'AVAILABLE', slotType: 'STANDARD' },
      { zoneId: zoneA.id, slotCode: 'A-10', status: 'AVAILABLE', slotType: 'STANDARD' },
      { zoneId: zoneB.id, slotCode: 'B-01', status: 'AVAILABLE', slotType: 'EV' },
      { zoneId: zoneB.id, slotCode: 'B-02', status: 'OCCUPIED', slotType: 'EV' },
      { zoneId: zoneB.id, slotCode: 'B-03', status: 'AVAILABLE', slotType: 'VIP' },
      { zoneId: zoneB.id, slotCode: 'B-04', status: 'RESERVED', slotType: 'VIP' },
      { zoneId: zoneB.id, slotCode: 'B-05', status: 'AVAILABLE', slotType: 'HANDICAP' },
      { zoneId: zoneB.id, slotCode: 'B-06', status: 'AVAILABLE', slotType: 'STANDARD' }
    ]

    await prisma.parkingSlot.createMany({ data: slots })
    console.info('Initialized default facility (BaySignal Hub — Jaipur) with 16 bays.')
  }

  const adminCount = await prisma.user.count({ where: { role: 'PLATFORM_ADMIN' } })
  if (adminCount === 0) {
    const totalUsers = await prisma.user.count()
    if (totalUsers === 1) {
      const firstUser = await prisma.user.findFirst({ select: { id: true, email: true } })
      if (firstUser) {
        await prisma.user.update({
          where: { id: firstUser.id },
          data: { role: 'PLATFORM_ADMIN' }
        })
        console.info(`Promoted initial operator (${firstUser.email}) to PLATFORM_ADMIN.`)
      }
    }
  }

  // Ensure demo role accounts (if registered) are linked to the default facility
  const defaultFacility = await prisma.facility.findFirst({
    where: { organizationId: { not: null } },
    select: { id: true, organizationId: true }
  })
  if (defaultFacility?.organizationId) {
    const roleMappings = [
      { email: 'manager@baysignal.dev', membershipRole: 'FACILITY_MANAGER', facilityRole: 'FACILITY_MANAGER' },
      { email: 'tech@baysignal.dev', membershipRole: 'DEVICE_TECHNICIAN', facilityRole: 'DEVICE_TECHNICIAN' },
      { email: 'attendant@baysignal.dev', membershipRole: 'ATTENDANT', facilityRole: 'ATTENDANT' }
    ]
    for (const mapping of roleMappings) {
      const u = await prisma.user.findUnique({ where: { email: mapping.email }, select: { id: true } })
      if (!u) continue
      const membership = await prisma.organizationMembership.upsert({
        where: { organizationId_userId: { organizationId: defaultFacility.organizationId, userId: u.id } },
        update: { role: mapping.membershipRole, status: 'ACTIVE' },
        create: {
          organizationId: defaultFacility.organizationId,
          userId: u.id,
          role: mapping.membershipRole,
          status: 'ACTIVE'
        }
      })
      await prisma.facilityAccess.upsert({
        where: { membershipId_facilityId: { membershipId: membership.id, facilityId: defaultFacility.id } },
        update: { role: mapping.facilityRole },
        create: {
          membershipId: membership.id,
          facilityId: defaultFacility.id,
          role: mapping.facilityRole
        }
      })
    }
  }
}
