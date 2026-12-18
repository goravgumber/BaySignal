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

    // Seed initial edge devices if none exist
    const deviceCount = await prisma.device.count()
    if (deviceCount === 0) {
      await prisma.device.createMany({
        data: [
          {
            facilityId: defaultFacility.id,
            deviceCode: 'RPI-EDGE-01',
            zone: 'Zone A · Main Deck',
            status: 'ONLINE',
            ingestionEnabled: true,
            cpuPercent: 34.2,
            ramPercent: 51.8,
            temperature: 46.5,
            ipAddress: '10.14.2.101'
          },
          {
            facilityId: defaultFacility.id,
            deviceCode: 'RPI-EDGE-02',
            zone: 'Zone B · EV & Priority',
            status: 'ONLINE',
            ingestionEnabled: true,
            cpuPercent: 28.4,
            ramPercent: 44.1,
            temperature: 43.2,
            ipAddress: '10.14.2.102'
          },
          {
            facilityId: defaultFacility.id,
            deviceCode: 'ANPR-GATE-IN',
            zone: 'Entry Gate · North',
            status: 'ONLINE',
            ingestionEnabled: true,
            cpuPercent: 41.7,
            ramPercent: 58.3,
            temperature: 49.0,
            ipAddress: '10.14.2.110'
          },
          {
            facilityId: defaultFacility.id,
            deviceCode: 'ANPR-GATE-OUT',
            zone: 'Exit Gate · South',
            status: 'MAINTENANCE',
            ingestionEnabled: false,
            cpuPercent: 12.1,
            ramPercent: 29.5,
            temperature: 38.4,
            ipAddress: '10.14.2.111'
          }
        ]
      })
      console.info('Seeded 4 default edge devices for BaySignal Hub.')
    }

    // Seed initial alerts if none exist
    const alertCount = await prisma.alert.count()
    if (alertCount === 0) {
      await prisma.alert.createMany({
        data: [
          {
            facilityId: defaultFacility.id,
            severity: 'WARNING',
            title: 'Conflicting Bay Signal · A-04',
            description: 'Edge camera occlusion detected on Zone A bay A-04; reservation lock is active while visual confidence dropped below 0.72.',
            isResolved: false
          },
          {
            facilityId: defaultFacility.id,
            severity: 'CRITICAL',
            title: 'Exit ANPR Gate Calibration Drift',
            description: 'ANPR-GATE-OUT switched to maintenance mode after 3 consecutive low-contrast plate reads at dusk.',
            isResolved: false
          },
          {
            facilityId: defaultFacility.id,
            severity: 'INFO',
            title: 'EV Bay B-02 Dwell Threshold',
            description: 'Vehicle in EV priority bay B-02 exceeded 180 min standard session window; tariff tier 2 active.',
            isResolved: false
          },
          {
            facilityId: defaultFacility.id,
            severity: 'INFO',
            title: 'RPI-EDGE-01 Firmware Sync',
            description: 'Ed25519 signing key rotated and edge occupancy model v2.4 verified across 10 bays.',
            isResolved: true
          }
        ]
      })
      console.info('Seeded 4 default operational alerts.')
    }

    // Seed initial reservations if none exist
    const reservationCount = await prisma.reservation.count()
    if (reservationCount === 0) {
      const driverUser = await prisma.user.findUnique({ where: { email: 'driver@baysignal.dev' }, select: { id: true } })
        || await prisma.user.findFirst({ select: { id: true } })
      const slots = await prisma.parkingSlot.findMany({
        where: { zone: { facilityId: defaultFacility.id } },
        select: { id: true, slotCode: true }
      })
      const slotByCode = Object.fromEntries(slots.map((s) => [s.slotCode, s.id]))
      const now = Date.now()
      const hr = 60 * 60 * 1000

      if (driverUser && slotByCode['A-02'] && slotByCode['A-04'] && slotByCode['B-04'] && slotByCode['A-06'] && slotByCode['B-01']) {
        await prisma.reservation.createMany({
          data: [
            {
              reservationCode: 'BS-9041',
              slotId: slotByCode['A-02'],
              userId: driverUser.id,
              vehicleNumber: 'RJ14CX4821',
              driverName: 'Priya Sharma',
              driverPhone: '+91 98290 11204',
              durationHours: 3,
              baseAmount: 90,
              totalAmount: 90,
              status: 'ACTIVE',
              paymentMethod: 'UPI',
              startTime: new Date(now - hr),
              endTime: new Date(now + 2 * hr)
            },
            {
              reservationCode: 'BS-9042',
              slotId: slotByCode['A-04'],
              userId: driverUser.id,
              vehicleNumber: 'RJ14EK9012',
              driverName: 'Rohan Kulkarni',
              driverPhone: '+91 98290 44190',
              durationHours: 2,
              baseAmount: 60,
              totalAmount: 60,
              status: 'UPCOMING',
              paymentMethod: 'FASTAG',
              startTime: new Date(now + hr),
              endTime: new Date(now + 3 * hr)
            },
            {
              reservationCode: 'BS-9043',
              slotId: slotByCode['B-04'],
              userId: driverUser.id,
              vehicleNumber: 'RJ14EV2026',
              driverName: 'Ananya Verma',
              driverPhone: '+91 98290 77312',
              durationHours: 4,
              baseAmount: 200,
              totalAmount: 200,
              status: 'UPCOMING',
              paymentMethod: 'UPI',
              startTime: new Date(now + 2 * hr),
              endTime: new Date(now + 6 * hr)
            },
            {
              reservationCode: 'BS-8994',
              slotId: slotByCode['A-06'],
              userId: driverUser.id,
              vehicleNumber: 'RJ14TA7730',
              driverName: 'Vikram Rathore',
              driverPhone: '+91 98290 33018',
              durationHours: 2,
              baseAmount: 60,
              totalAmount: 60,
              status: 'COMPLETED',
              paymentMethod: 'CARD',
              startTime: new Date(now - 6 * hr),
              endTime: new Date(now - 4 * hr)
            },
            {
              reservationCode: 'BS-8981',
              slotId: slotByCode['B-01'],
              userId: driverUser.id,
              vehicleNumber: 'RJ14EV1109',
              driverName: 'Meera Nair',
              driverPhone: '+91 98290 55920',
              durationHours: 1,
              baseAmount: 50,
              totalAmount: 50,
              status: 'CANCELLED',
              paymentMethod: 'UPI',
              startTime: new Date(now - 3 * hr),
              endTime: new Date(now - 2 * hr)
            }
          ]
        })
        console.info('Seeded 5 default reservations.')
      }
    }
  }
}
