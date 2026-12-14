import { MetricCard } from '../components/widgets/MetricCard';
import { ChartWidget } from '../components/widgets/ChartWidget';
import { Button } from '../components/ui/Button';
import {
  Users,
  Calendar,
  Download,
  Church,
  Megaphone,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  useDashboardOverview,
  useUserGrowth,
  useActivityStatistics,
  useMostActiveParishes,
} from '../lib/hooks/useDashboard';
import { useTranslation } from 'react-i18next';
import { currentLocale } from '../i18n';

// All data now comes from backend APIs

export function Dashboard() {
  const { t } = useTranslation();
  const locale = currentLocale();
  const { data: overview, isLoading: overviewLoading } = useDashboardOverview();
  const { data: userGrowth, isLoading: growthLoading } = useUserGrowth(12);

  // Get current month date range for activity statistics
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const startDate = startOfMonth.toISOString().split('T')[0];
  const endDate = endOfMonth.toISOString().split('T')[0];

  const { data: activityStats } = useActivityStatistics(startDate, endDate);
  const { data: activeParishes } = useMostActiveParishes(5);

  // Transform user growth data for charts
  const growthData = userGrowth?.map((item) => ({
    month: new Date(item.month).toLocaleDateString(locale, { month: 'short' }),
    nouveaux: item.newUsers,
  })) || [];

  if (overviewLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Metrics Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{t('dashboard.todayTitle')}</h2>
            <p className="text-sm text-gray-600">{t('dashboard.todaySubtitle')}</p>
          </div>
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            {t('common.export')}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title={t('dashboard.totalUsers')}
            value={overview?.overview.totalUsers.toString() || '0'}
            change={t('dashboard.newThisMonth', { count: overview?.recentActivity.newUsersLast30Days || 0 })}
            changeType="increase"
            icon={Users}
            iconBgColor="bg-blue-50"
            iconColor="text-blue-600"
          />
          <MetricCard
            title={t('dashboard.scheduledMasses')}
            value={overview?.overview.totalCelebrations.toString() || '0'}
            change={t('dashboard.thisWeek', { count: overview?.recentActivity.upcomingCelebrationsNext7Days || 0 })}
            changeType="increase"
            icon={Church}
            iconBgColor="bg-purple-50"
            iconColor="text-purple-600"
          />
          <MetricCard
            title={t('dashboard.activities')}
            value={overview?.overview.totalActivities.toString() || '0'}
            changeType="neutral"
            icon={Calendar}
            iconBgColor="bg-green-50"
            iconColor="text-green-600"
          />
          <MetricCard
            title={t('dashboard.activeAnnouncements')}
            value={overview?.recentActivity.activeAnnouncements.toString() || '0'}
            changeType="neutral"
            icon={Megaphone}
            iconBgColor="bg-orange-50"
            iconColor="text-orange-600"
          />
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Member Growth Chart */}
        <ChartWidget title={t('dashboard.userGrowth')} subtitle={t('dashboard.userGrowthSubtitle')}>
          {growthLoading ? (
            <div className="flex items-center justify-center h-[300px]">
              <p className="text-gray-500">{t('common.loading')}</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={growthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="nouveaux" fill="#3b82f6" name={t('dashboard.newUsers')} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartWidget>

        {/* Statistics Overview */}
        <ChartWidget title={t('dashboard.generalStats')} subtitle={t('dashboard.generalStatsSubtitle')}>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">{t('dashboard.units')}</p>
              <p className="text-2xl font-bold text-blue-600">
                {overview?.overview.totalEcclesiasticalUnits || 0}
              </p>
            </div>
            <div className="p-4 bg-green-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">{t('dashboard.confessions')}</p>
              <p className="text-2xl font-bold text-green-600">
                {overview?.overview.totalConfessions || 0}
              </p>
            </div>
            <div className="p-4 bg-purple-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">{t('dashboard.holyPlaces')}</p>
              <p className="text-2xl font-bold text-purple-600">
                {overview?.overview.totalHolyPlaces || 0}
              </p>
            </div>
            <div className="p-4 bg-orange-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">{t('dashboard.sacredObjects')}</p>
              <p className="text-2xl font-bold text-orange-600">
                {overview?.overview.totalSacredObjects || 0}
              </p>
            </div>
          </div>
          <div className="mt-6 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-2">{t('dashboard.recentActivity')}</p>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">{t('dashboard.newUsers')}</p>
                <p className="text-xl font-bold text-indigo-600">
                  {overview?.recentActivity.newUsersLast30Days || 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">{t('dashboard.activeAnnouncements')}</p>
                <p className="text-xl font-bold text-purple-600">
                  {overview?.recentActivity.activeAnnouncements || 0}
                </p>
              </div>
            </div>
          </div>
        </ChartWidget>
      </div>

      {/* Activity Statistics for Current Month */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartWidget title={t('dashboard.monthActivity')} subtitle={t('dashboard.monthRange', { from: startOfMonth.toLocaleDateString(locale), to: endOfMonth.toLocaleDateString(locale) })}>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-purple-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">{t('dashboard.massesCreated')}</p>
              <p className="text-3xl font-bold text-purple-600">
                {activityStats?.statistics.celebrationsCreated || 0}
              </p>
            </div>
            <div className="p-4 bg-green-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">{t('dashboard.activitiesCreated')}</p>
              <p className="text-3xl font-bold text-green-600">
                {activityStats?.statistics.activitiesCreated || 0}
              </p>
            </div>
            <div className="p-4 bg-orange-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">{t('dashboard.announcementsPublished')}</p>
              <p className="text-3xl font-bold text-orange-600">
                {activityStats?.statistics.announcementsPublished || 0}
              </p>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">{t('dashboard.newUsers')}</p>
              <p className="text-3xl font-bold text-blue-600">
                {activityStats?.statistics.newUsers || 0}
              </p>
            </div>
          </div>
        </ChartWidget>

        {/* Most Active Parishes */}
        <ChartWidget title={t('dashboard.topParishes')} subtitle={t('dashboard.topParishesSubtitle')}>
          <div className="space-y-3">
            {activeParishes && activeParishes.length > 0 ? (
              activeParishes.map((parish, index) => (
                <div
                  key={parish.code}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-bold text-indigo-600">{index + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {parish.libelle}
                    </p>
                    <p className="text-xs text-gray-500">
                      {t('dashboard.subscribers', { count: parish.subscribers })}
                    </p>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded">
                      {t('dashboard.masses', { count: parish.celebrations })}
                    </span>
                    <span className="px-2 py-1 bg-green-100 text-green-700 rounded">
                      {t('dashboard.activitiesCount', { count: parish.activities })}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                {t('dashboard.noParish')}
              </div>
            )}
          </div>
        </ChartWidget>
      </div>

    </div>
  );
}
