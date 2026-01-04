import { useState, useEffect } from 'react'
import { supabase } from '../services/supabase'
import { getCustomers } from '../services/customers'
import { getHouses } from '../services/houses'
import { getRooms } from '../services/rooms'
import { getRents } from '../services/rents'
import { formatCurrency } from '../utils/helpers'

function Dashboard() {
  const [stats, setStats] = useState({
    customers: 0,
    houses: 0,
    rooms: 0,
    availableRooms: 0,
    rentedRooms: 0,
    activeRents: 0,
    totalRevenue: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const [customers, houses, rooms, rents] = await Promise.all([
        getCustomers(),
        getHouses(),
        getRooms(),
        getRents(),
      ])

      const availableRooms = rooms.filter((r) => r.status === 'available').length
      const rentedRooms = rooms.filter((r) => r.status === 'rented').length
      const activeRents = rents.filter((r) => {
        const endDate = new Date(r.end_date)
        return endDate >= new Date()
      }).length

      const totalRevenue = rents.reduce((sum, rent) => {
        return sum + (rent.payment_amount || 0)
      }, 0)

      setStats({
        customers: customers.length,
        houses: houses.length,
        rooms: rooms.length,
        availableRooms,
        rentedRooms,
        activeRents,
        totalRevenue,
      })
    } catch (error) {
      console.error('Error loading stats:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const statCards = [
    {
      title: 'Total Customers',
      value: stats.customers,
      icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z',
      color: 'bg-blue-500',
    },
    {
      title: 'Total Houses',
      value: stats.houses,
      icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
      color: 'bg-green-500',
    },
    {
      title: 'Total Rooms',
      value: stats.rooms,
      icon: 'M4 5a2 2 0 012-2h12a2 2 0 012 2v16a2 2 0 01-2 2H6a2 2 0 01-2-2V5z',
      color: 'bg-purple-500',
    },
    {
      title: 'Available Rooms',
      value: stats.availableRooms,
      icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
      color: 'bg-teal-500',
    },
    {
      title: 'Rented Rooms',
      value: stats.rentedRooms,
      icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
      color: 'bg-orange-500',
    },
    {
      title: 'Active Rents',
      value: stats.activeRents,
      icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
      color: 'bg-indigo-500',
    },
    {
      title: 'Total Revenue',
      value: formatCurrency(stats.totalRevenue),
      icon: 'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z',
      color: 'bg-yellow-500',
    },
  ]

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">{stat.value}</p>
              </div>
              <div className={`${stat.color} p-3 rounded-lg`}>
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={stat.icon} />
                </svg>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default Dashboard

