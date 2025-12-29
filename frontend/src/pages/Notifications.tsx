import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell, Check, Trash2, AlertCircle } from 'lucide-react';
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3002/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function Notifications() {
  const [unreadOnly, setUnreadOnly] = useState(false);

  const { data: notifications = [], refetch } = useQuery({
    queryKey: ['notifications', unreadOnly],
    queryFn: async () => {
      const response = await api.get('/notifications', {
        params: { unread_only: unreadOnly }
      });
      return response.data;
    },
    refetchInterval: 30000, // Refrescar cada 30s
  });

  const markAsRead = async (id) => {
    await api.put(`/notifications/${id}/read`);
    refetch();
  };

  const markAllAsRead = async () => {
    await api.put('/notifications/read-all');
    refetch();
  };

  const deleteNotification = async (id) => {
    await api.delete(`/notifications/${id}`);
    refetch();
  };

  const getIcon = (type) => {
    switch(type) {
      case 'warning': return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      case 'error': return <AlertCircle className="w-5 h-5 text-red-600" />;
      default: return <Bell className="w-5 h-5 text-blue-600" />;
    }
  };

  const getBgColor = (type) => {
    switch(type) {
      case 'warning': return 'bg-yellow-50 border-yellow-200';
      case 'error': return 'bg-red-50 border-red-200';
      default: return 'bg-blue-50 border-blue-200';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Notificaciones</h1>
        <button
          onClick={markAllAsRead}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Marcar todas como leídas
        </button>
      </div>

      <div className="mb-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="rounded"
          />
          <span>Mostrar solo no leídas</span>
        </label>
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <p className="text-gray-500">No hay notificaciones</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`p-4 border rounded-lg flex justify-between items-start gap-4 ${getBgColor(notif.type)}`}
            >
              <div className="flex gap-4 flex-1">
                {getIcon(notif.type)}
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{notif.title}</h3>
                  <p className="text-gray-600 text-sm mt-1">{notif.message}</p>
                  <p className="text-gray-400 text-xs mt-2">
                    {new Date(notif.created_at).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                {!notif.read_at && (
                  <button
                    onClick={() => markAsRead(notif.id)}
                    className="p-2 hover:bg-gray-200 rounded-lg"
                    title="Marcar como leída"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => deleteNotification(notif.id)}
                  className="p-2 hover:bg-gray-200 rounded-lg"
                  title="Eliminar"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
