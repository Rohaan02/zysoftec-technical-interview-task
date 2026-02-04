import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { format } from 'date-fns';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import { ArrowLeft, Filter, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

const AuditLog = () => {
  const { boardId } = useParams();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState(null);
  const [filters, setFilters] = useState({
    page: 1,
    userId: '',
    action: '',
    entityType: ''
  });
  const [selectedLog, setSelectedLog] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  useEffect(() => {
    fetchAuditLogs();
  }, [filters]);

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });

      const response = await api.get(`/audit/${boardId}?${params}`);
      setLogs(response.data.auditLogs);
      setPagination(response.data.pagination);
    } catch (error) {
      setError('Failed to load audit logs');
      console.error('Error fetching audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? value : 1 // Reset to page 1 when changing filters
    }));
  };

  const getActionIcon = (action) => {
    const iconMap = {
      board_created: '📋',
      board_updated: '✏️',
      board_deleted: '🗑️',
      member_invited: '👥',
      member_removed: '🚫',
      list_created: '📝',
      list_updated: '📝',
      list_deleted: '🗑️',
      list_moved: '↔️',
      card_created: '🃏',
      card_updated: '✏️',
      card_deleted: '🗑️',
      card_moved: '↔️',
      card_archived: '📦'
    };
    return iconMap[action] || '📝';
  };

  const formatAction = (action) => {
    return action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const renderAuditDetails = (log) => {
    const { action, details, oldValues, newValues } = log;

    switch (action) {
      case 'board_created':
        return (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-medium">Board Name:</span>
              <span>{details?.name}</span>
            </div>
            {details?.description && (
              <div className="flex items-start gap-2">
                <span className="font-medium">Description:</span>
                <span className="text-sm">{details.description}</span>
              </div>
            )}
          </div>
        );

      case 'board_updated':
        return (
          <div className="space-y-3">
            {oldValues?.name !== newValues?.name && (
              <div className="space-y-1">
                <span className="font-medium">Name Changed:</span>
                <div className="text-sm">
                  <span className="text-red-600">− {oldValues?.name}</span>
                  <br />
                  <span className="text-green-600">+ {newValues?.name}</span>
                </div>
              </div>
            )}
            {oldValues?.description !== newValues?.description && (
              <div className="space-y-1">
                <span className="font-medium">Description Changed:</span>
                <div className="text-sm">
                  <span className="text-red-600">− {oldValues?.description || 'None'}</span>
                  <br />
                  <span className="text-green-600">+ {newValues?.description || 'None'}</span>
                </div>
              </div>
            )}
          </div>
        );

      case 'member_invited':
        return (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-medium">Invited User:</span>
              <span>{details?.email}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">Role:</span>
              <Badge variant="secondary">Member</Badge>
            </div>
          </div>
        );

      case 'list_created':
        return (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-medium">List Name:</span>
              <span>{details?.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">Position:</span>
              <span>{details?.order}</span>
            </div>
          </div>
        );

      case 'card_created':
        return (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-medium">Card Title:</span>
              <span>{details?.title}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">Position:</span>
              <span>{details?.order}</span>
            </div>
          </div>
        );

      case 'card_moved':
        return (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-medium">Card:</span>
              <span>{details?.title}</span>
            </div>
            {details?.fromListId !== details?.toListId ? (
              <div className="space-y-1">
                <span className="font-medium">Moved between lists:</span>
                <div className="text-sm">
                  <span className="text-red-600">From position {details?.fromOrder}</span>
                  <br />
                  <span className="text-green-600">To position {details?.toOrder}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <span className="font-medium">Reordered within list:</span>
                <div className="text-sm">
                  <span className="text-red-600">From position {details?.fromOrder}</span>
                  <br />
                  <span className="text-green-600">To position {details?.toOrder}</span>
                </div>
              </div>
            )}
          </div>
        );

      case 'card_updated':
        return (
          <div className="space-y-3">
            {oldValues?.title !== newValues?.title && (
              <div className="space-y-1">
                <span className="font-medium">Title Changed:</span>
                <div className="text-sm">
                  <span className="text-red-600">− {oldValues?.title}</span>
                  <br />
                  <span className="text-green-600">+ {newValues?.title}</span>
                </div>
              </div>
            )}
            {oldValues?.description !== newValues?.description && (
              <div className="space-y-1">
                <span className="font-medium">Description Changed:</span>
                <div className="text-sm">
                  <span className="text-red-600">− {oldValues?.description || 'None'}</span>
                  <br />
                  <span className="text-green-600">+ {newValues?.description || 'None'}</span>
                </div>
              </div>
            )}
          </div>
        );

      default:
        return (
          <div className="text-sm text-muted-foreground">
            {details && Object.keys(details).length > 0
              ? (
                <pre className="text-xs bg-muted p-2 rounded overflow-auto">
                  {JSON.stringify(details, null, 2)}
                </pre>
              )
              : 'No additional details available'
            }
          </div>
        );
    }
  };

  if (loading && filters.page === 1) {
    return <LoadingSpinner message="Loading audit logs..." />;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <Link
            to={`/board/${boardId}`}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-800"
          >
            <ArrowLeft size={20} />
            <span>Back to Board</span>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Audit Log</h1>
        </div>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter size={20} />
            <span>Filters</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex space-x-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Action</label>
              <Select value={filters.action} onValueChange={(value) => handleFilterChange('action', value)}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="All Actions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="board_created">Board Created</SelectItem>
                  <SelectItem value="member_invited">Member Invited</SelectItem>
                  <SelectItem value="list_created">List Created</SelectItem>
                  <SelectItem value="card_created">Card Created</SelectItem>
                  <SelectItem value="card_updated">Card Updated</SelectItem>
                  <SelectItem value="card_moved">Card Moved</SelectItem>
                  <SelectItem value="card_deleted">Card Deleted</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Entity Type</label>
              <Select value={filters.entityType} onValueChange={(value) => handleFilterChange('entityType', value)}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="All Entity Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="board">Board</SelectItem>
                  <SelectItem value="list">List</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="member">Member</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md mb-6">
          {error}
        </div>
      )}

      {/* Audit Logs */}
      <Card>
        {logs.length === 0 ? (
          <CardContent className="text-center py-12">
            <p className="text-muted-foreground text-lg">No audit logs found</p>
          </CardContent>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                      Action
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                      Entity Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                      Date & Time
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {logs.map((log) => (
                    <tr key={log._id} className="hover:bg-muted/50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <span className="text-lg mr-2">{getActionIcon(log.action)}</span>
                          <span className="text-sm font-medium">
                            {formatAction(log.action)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium">{log.userId.name}</div>
                        <div className="text-sm text-muted-foreground">{log.userId.email}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm capitalize">
                          {log.entityType}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                        {format(new Date(log.timestamp), 'MMM d, yyyy h:mm a')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedLog(log);
                            setShowDetailsModal(true);
                          }}
                        >
                          <Eye size={16} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination && (
              <div className="px-4 py-3 flex items-center justify-between border-t sm:px-6">
                <div className="flex-1 flex justify-between sm:hidden">
                  <Button
                    onClick={() => handleFilterChange('page', pagination.currentPage - 1)}
                    disabled={!pagination.hasPrevPage}
                    variant="outline"
                  >
                    Previous
                  </Button>
                  <Button
                    onClick={() => handleFilterChange('page', pagination.currentPage + 1)}
                    disabled={!pagination.hasNextPage}
                    variant="outline"
                  >
                    Next
                  </Button>
                </div>
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Showing <span className="font-medium">{(pagination.currentPage - 1) * pagination.itemsPerPage + 1}</span>
                      {' '}to{' '}
                      <span className="font-medium">
                        {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)}
                      </span>
                      {' '}of{' '}
                      <span className="font-medium">{pagination.totalItems}</span> results
                    </p>
                  </div>
                  <div>
                    <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                      <Button
                        onClick={() => handleFilterChange('page', pagination.currentPage - 1)}
                        disabled={!pagination.hasPrevPage}
                        variant="outline"
                        className="rounded-l-md"
                      >
                        Previous
                      </Button>
                      <span className="px-4 py-2 border border-border bg-muted text-sm">
                        Page {pagination.currentPage} of {pagination.totalPages}
                      </span>
                      <Button
                        onClick={() => handleFilterChange('page', pagination.currentPage + 1)}
                        disabled={!pagination.hasNextPage}
                        variant="outline"
                        className="rounded-r-md"
                      >
                        Next
                      </Button>
                    </nav>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Audit Log Details Modal */}
      <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="text-lg">{getActionIcon(selectedLog?.action)}</div>
              Audit Log Details
            </DialogTitle>
            <DialogDescription>
              Detailed information about this audit log entry
            </DialogDescription>
          </DialogHeader>

          {selectedLog && (
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Action</label>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-lg">{getActionIcon(selectedLog.action)}</span>
                    <Badge variant="secondary">{formatAction(selectedLog.action)}</Badge>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Entity Type</label>
                  <div className="mt-1">
                    <Badge variant="outline" className="capitalize">{selectedLog.entityType}</Badge>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">User</label>
                  <div className="mt-1">
                    <div className="font-medium">{selectedLog.userId.name}</div>
                    <div className="text-sm text-muted-foreground">{selectedLog.userId.email}</div>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Timestamp</label>
                  <div className="mt-1">
                    <div className="font-medium">
                      {format(new Date(selectedLog.timestamp), 'MMM d, yyyy')}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {format(new Date(selectedLog.timestamp), 'h:mm:ss a')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action-specific details */}
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-3 block">Details</label>
                <Card className="p-4">
                  {renderAuditDetails(selectedLog)}
                </Card>
              </div>

              {/* Technical Information */}
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-3 block">Technical Information</label>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Entity ID:</span>
                    <div className="font-mono text-xs mt-1">{selectedLog.entityId}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">IP Address:</span>
                    <div className="font-mono text-xs mt-1">{selectedLog.ipAddress || 'N/A'}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AuditLog;