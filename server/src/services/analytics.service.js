const analyticsRepo = require('../repositories/analytics.repository');

const REGION_DESTINATIONS = {
  'Miền Bắc': ['Hạ Long', 'Sa Pa', 'Ninh Bình', 'Hà Giang'],
  'Miền Trung - Tây Nguyên': ['Đà Nẵng', 'Huế', 'Nha Trang', 'Quy Nhơn', 'Đà Lạt'],
  'Miền Nam': ['Phú Quốc', 'Côn Đảo', 'Cần Thơ']
};

const TYPE_LABEL_MAP = {
  FLIGHT: 'Vé Máy Bay',
  TRAIN: 'Tàu Hỏa',
  COACH: 'Xe Limousine'
};

function mapDestinationToRegion(dest) {
  for (const [region, list] of Object.entries(REGION_DESTINATIONS)) {
    if (list.includes(dest)) return region;
  }
  return 'Khác';
}

function maskCreditCard(card) {
  if (!card) return 'Chưa có';
  const digits = String(card).replace(/\s+/g, '');
  if (digits.length <= 4) return digits;
  return `****-****-****-${digits.slice(-4)}`;
}

function percentile(sortedArr, p) {
  if (!sortedArr.length) return 0;
  const idx = (sortedArr.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedArr[lo];
  return sortedArr[lo] + (sortedArr[hi] - sortedArr[lo]) * (idx - lo);
}

function computeDescriptiveStats(values) {
  if (!values.length) {
    return { count: 0, mean: 0, std: 0, min: 0, q1: 0, median: 0, q3: 0, max: 0 };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const count = sorted.length;
  const mean = sorted.reduce((acc, v) => acc + v, 0) / count;
  const variance = count > 1
    ? sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (count - 1)
    : 0;
  return {
    count,
    mean,
    std: Math.sqrt(variance),
    min: sorted[0],
    q1: percentile(sorted, 0.25),
    median: percentile(sorted, 0.5),
    q3: percentile(sorted, 0.75),
    max: sorted[count - 1]
  };
}

class AnalyticsService {
  async getBusinessDashboardData(query = {}) {
    const {
      region = 'ALL',
      destination = 'ALL',
      status = 'ALL',
      period = 'all',
      monthFrom,
      monthTo
    } = query;

    let filterDestinations = null;
    if (destination && destination !== 'ALL') {
      filterDestinations = [destination];
    } else if (region && region !== 'ALL' && REGION_DESTINATIONS[region]) {
      filterDestinations = REGION_DESTINATIONS[region];
    }

    const parsedFrom = monthFrom ? parseInt(monthFrom, 10) : null;
    const parsedTo = monthTo ? parseInt(monthTo, 10) : null;

    const filters = {
      destinations: filterDestinations,
      status,
      period,
      monthFrom: Number.isInteger(parsedFrom) ? parsedFrom : null,
      monthTo: Number.isInteger(parsedTo) ? parsedTo : null
    };

    const [
      allDestinations,
      monthBounds,
      overview,
      transportOverview,
      transportBreakdownRaw,
      transportDetailsRaw,
      monthlyRaw,
      topTours,
      destinations,
      statusRaw,
      ratingsRaw,
      filteredBookingsRaw
    ] = await Promise.all([
      analyticsRepo.getAllDestinations(),
      analyticsRepo.getBookingMonthBounds(),
      analyticsRepo.getOverviewKpi(filters),
      analyticsRepo.getTransportKpi(filters),
      analyticsRepo.getTransportTypeBreakdown(filters),
      analyticsRepo.getTransportBookingDetails(filters),
      analyticsRepo.getMonthlyRevenueTrend(filters),
      analyticsRepo.getTopTours(6, filters),
      analyticsRepo.getDestinationDistribution(filters),
      analyticsRepo.getStatusDistribution(filters),
      analyticsRepo.getRatingDistribution(filters),
      analyticsRepo.getFilteredTourBookings(filters)
    ]);

    // Format monthly trend data with readable labels
    const monthlyTrend = monthlyRaw.map(item => {
      const parts = item.month_key.split('-');
      const monthNum = parts[1];
      return {
        ...item,
        monthLabel: `Thg ${monthNum}/${parts[0].slice(2)}`,
        revenueMillion: Number((item.revenue / 1000000).toFixed(1)),
        lostRevenueMillion: Number((item.lost_revenue / 1000000).toFixed(1))
      };
    });

    // Calculate total bookings for status percentage
    const totalBookings = overview.total_bookings || 1;
    const bookingStatus = statusRaw.map(item => ({
      status: item.status,
      count: item.count,
      percentage: Number(((item.count / totalBookings) * 100).toFixed(1))
    }));

    // Format destination data
    const destinationStats = destinations.map(item => ({
      ...item,
      revenueMillion: Number((item.revenue / 1000000).toFixed(1))
    }));

    // Conversion rate & avg successful price
    const conversionRate = overview.total_bookings > 0
      ? Number(((overview.successful_bookings / overview.total_bookings) * 100).toFixed(1))
      : 0;
    const avgPricePerBookingMillion = overview.successful_bookings > 0
      ? Number(((overview.total_revenue / overview.successful_bookings) / 1000000).toFixed(2))
      : 0;

    // Transport category breakdown
    const transportBreakdown = transportBreakdownRaw.map(t => ({
      type: t.type,
      label: TYPE_LABEL_MAP[t.type] || t.type,
      booking_count: t.booking_count,
      revenue: t.total_revenue,
      revenueMillion: Number((t.total_revenue / 1000000).toFixed(1))
    }));

    const transportDetails = transportDetailsRaw.map(t => ({
      ...t,
      transport_name: TYPE_LABEL_MAP[t.transport_type] || t.transport_type
    }));

    // Product Category Mix (Tours vs Transports)
    const tourRevenue = overview.total_revenue || 0;
    const transportRevenue = transportOverview.transport_revenue || 0;
    const totalEcoRevenue = tourRevenue + transportRevenue;

    const categoryMix = [
      {
        category: 'Tour Du Lịch',
        revenue: tourRevenue,
        revenueMillion: Number((tourRevenue / 1000000).toFixed(1)),
        bookings: overview.total_bookings,
        percentage: totalEcoRevenue > 0 ? Number(((tourRevenue / totalEcoRevenue) * 100).toFixed(1)) : 100
      },
      {
        category: 'Vé Máy Bay & Xe',
        revenue: transportRevenue,
        revenueMillion: Number((transportRevenue / 1000000).toFixed(1)),
        bookings: transportOverview.total_transport_bookings,
        percentage: totalEcoRevenue > 0 ? Number(((transportRevenue / totalEcoRevenue) * 100).toFixed(1)) : 0
      }
    ];

    // Enrich filtered tour bookings + build EDA stats, Regional Share, Heatmap, Boxplot
    const tourBookingDetails = filteredBookingsRaw.map(row => ({
      booking_id: row.booking_id,
      customer_name: row.customer_name,
      tour_title: row.tour_title,
      destination: row.destination,
      region: mapDestinationToRegion(row.destination),
      booking_date: row.booking_date,
      month: row.month,
      status: row.status,
      price: row.price,
      credit_card: maskCreditCard(row.credit_card)
    }));

    // Region distribution & prices grouped by region
    const regionGroups = {};
    const heatmapCounts = {};
    const monthSet = new Set();

    tourBookingDetails.forEach(item => {
      const reg = item.region;
      if (!regionGroups[reg]) {
        regionGroups[reg] = { region: reg, count: 0, revenue: 0, prices: [] };
      }
      regionGroups[reg].count += 1;
      if (item.status === 'CONFIRMED' || item.status === 'COMPLETED') {
        regionGroups[reg].revenue += item.price;
      }
      regionGroups[reg].prices.push(item.price / 1000000);

      if (item.month) {
        monthSet.add(item.month);
        if (!heatmapCounts[reg]) heatmapCounts[reg] = {};
        heatmapCounts[reg][item.month] = (heatmapCounts[reg][item.month] || 0) + 1;
      }
    });

    const totalTourCount = tourBookingDetails.length || 1;
    const regionDistribution = Object.values(regionGroups)
      .map(g => ({
        region: g.region,
        count: g.count,
        revenueMillion: Number((g.revenue / 1000000).toFixed(1)),
        percentage: Number(((g.count / totalTourCount) * 100).toFixed(1))
      }))
      .sort((a, b) => b.count - a.count);

    const priceBoxplotByRegion = Object.values(regionGroups).map(g => {
      const s = computeDescriptiveStats(g.prices);
      return {
        region: g.region,
        count: s.count,
        min: Number(s.min.toFixed(2)),
        q1: Number(s.q1.toFixed(2)),
        median: Number(s.median.toFixed(2)),
        q3: Number(s.q3.toFixed(2)),
        max: Number(s.max.toFixed(2)),
        mean: Number(s.mean.toFixed(2))
      };
    });

    const sortedMonths = Array.from(monthSet).sort((a, b) => a - b);
    const orderedRegions = Object.keys(REGION_DESTINATIONS).filter(r => heatmapCounts[r]);
    if (heatmapCounts['Khác']) orderedRegions.push('Khác');

    let heatmapMax = 0;
    const heatmapRows = orderedRegions.map(reg => {
      const values = sortedMonths.map(m => {
        const val = heatmapCounts[reg]?.[m] || 0;
        if (val > heatmapMax) heatmapMax = val;
        return { month: m, count: val };
      });
      return { region: reg, values };
    });

    const seasonalityHeatmap = {
      months: sortedMonths.map(m => ({ month: m, label: `Thg ${String(m).padStart(2, '0')}` })),
      rows: heatmapRows,
      maxCount: heatmapMax
    };

    const priceDescriptiveStats = computeDescriptiveStats(
      tourBookingDetails.map(b => b.price)
    );

    // Normalize 1-5 stars rating distribution
    const ratingMap = new Map(ratingsRaw.map(r => [Number(r.rating), r.count]));
    const ratings = [1, 2, 3, 4, 5].map(star => ({
      rating: star,
      label: `${star} Sao`,
      count: ratingMap.get(star) || 0
    }));

    return {
      filterOptions: {
        regions: Object.keys(REGION_DESTINATIONS),
        regionDestinations: REGION_DESTINATIONS,
        allDestinations,
        minMonth: monthBounds?.min_month || 1,
        maxMonth: monthBounds?.max_month || 12
      },
      appliedFilters: { region, destination, status, period, monthFrom: filters.monthFrom, monthTo: filters.monthTo },
      kpi: {
        totalRevenue: tourRevenue,
        totalRevenueMillion: Number((tourRevenue / 1000000).toFixed(1)),
        totalTransportRevenue: transportRevenue,
        totalTransportRevenueMillion: Number((transportRevenue / 1000000).toFixed(1)),
        totalEcoRevenueMillion: Number((totalEcoRevenue / 1000000).toFixed(1)),
        totalBookings: overview.total_bookings,
        totalTransportBookings: transportOverview.total_transport_bookings,
        successfulBookings: overview.successful_bookings,
        cancelledBookings: overview.cancelled_bookings,
        pendingBookings: overview.pending_bookings,
        conversionRate,
        avgPricePerBookingMillion,
        totalCustomers: overview.total_customers,
        activeTours: overview.active_tours,
        totalRoutes: transportOverview.total_routes,
        averageRating: overview.average_rating || 5.0
      },
      categoryMix,
      transportBreakdown,
      transportDetails,
      monthlyTrend,
      seasonalityHeatmap,
      regionDistribution,
      priceBoxplotByRegion,
      priceDescriptiveStats,
      topTours,
      destinations: destinationStats,
      bookingStatus,
      ratings,
      tourBookingDetails
    };
  }
}

module.exports = new AnalyticsService();
