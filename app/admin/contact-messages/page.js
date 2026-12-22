'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { contactApi } from '@/lib/api/frontend';

import { useAuth } from '../../hooks/useAuth';
import AdminRoute from '../../components/Auth/AdminRoute';
import NavBar from '../../components/Navigation/NavBar';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import logger from '@/lib/logger';

function ContactMessagesContent() {
  const { user, unreadCount } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchMessages();
    }
  }, [user]);

  const fetchMessages = async () => {
    try {
      const data = await contactApi.list();
      setMessages(data || []);
    } catch (error) {
      logger.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (messageId) => {
    try {
      await contactApi.markAsRead(messageId);
      
      // Update local state
      setMessages(prev => 
        prev.map(msg => 
          msg.id === messageId ? { ...msg, is_read: true } : msg
        )
      );
    } catch (error) {
      logger.error('Error:', error);
    }
  };

  const deleteMessage = async (messageId) => {
    if (!confirm('Are you sure you want to delete this message?')) {
      return;
    }

    try {
      await contactApi.delete(messageId);
      
      // Update local state
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
    } catch (error) {
      logger.error('Error:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <NavBar user={user} unreadCount={unreadCount} />
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <NavBar user={user} unreadCount={unreadCount} />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Contact Messages</h1>
          <p className="text-gray-600 mt-2">Messages sent through the contact form</p>
        </div>

        {messages.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500">No contact messages yet.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {messages.map((message) => (
              <div 
                key={message.id} 
                className={`bg-white rounded-lg shadow p-6 ${
                  !message.is_read ? 'border-l-4 border-purple-500' : ''
                }`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {message.subject}
                    </h3>
                    <p className="text-sm text-gray-600">
                      From: {message.email}
                    </p>
                    <p className="text-sm text-gray-500">
                      {new Date(message.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    {!message.is_read && (
                      <button
                        onClick={() => markAsRead(message.id)}
                        className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm hover:bg-green-200 transition-colors"
                      >
                        Mark as Read
                      </button>
                    )}
                    <button
                      onClick={() => deleteMessage(message.id)}
                      className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm hover:bg-red-200 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-gray-800 whitespace-pre-wrap">
                    {message.message}
                  </p>
                </div>

                {message.admin_notes && (
                  <div className="mt-4 bg-blue-50 rounded-lg p-4">
                    <h4 className="font-medium text-blue-900 mb-2">Admin Notes:</h4>
                    <p className="text-blue-800 whitespace-pre-wrap">
                      {message.admin_notes}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ContactMessagesPage() {
  return (
    <AdminRoute>
      <ContactMessagesContent />
    </AdminRoute>
  );
}
