import React from 'react';
import { Link } from 'react-router-dom';
import { Users, History, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

const BoardHeader = ({ board, onInviteClick }) => {
  return (
    <div className="relative overflow-hidden rounded-xl mx-6 mb-6">
      {/* Background with gradient */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-primary via-primary to-primary/80"
        style={{
          backgroundColor: board.backgroundColor || undefined,
          background: board.backgroundColor
            ? `linear-gradient(135deg, ${board.backgroundColor} 0%, ${board.backgroundColor}DD 100%)`
            : undefined
        }}
      />
      {/* Overlay pattern */}
      <div className="absolute inset-0 bg-black/10" />

      {/* Content */}
      <div className="relative px-6 py-12 md:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center space-x-4">
            <Link
              to="/dashboard"
              className="inline-flex items-center space-x-2 rounded-lg bg-white/10 px-3 py-2 text-white backdrop-blur-sm transition-all hover:bg-white/20"
            >
              <ArrowLeft size={18} />
              <span className="text-sm font-medium">Dashboard</span>
            </Link>

            <div className="min-w-0">
              <h1 className="text-2xl font-bold text-white md:text-3xl">{board.name}</h1>
              {board.description && (
                <p className="mt-2 text-white/80 text-sm md:text-base">{board.description}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-2 rounded-lg bg-white/10 px-3 py-2 text-white backdrop-blur-sm">
              <Users size={18} />
              <span className="text-sm font-medium">{board.members.length} members</span>
            </div>

            <div className="flex space-x-2">
              <Button asChild variant="secondary" size="sm">
                <Link to={`/board/${board._id}/audit`}>
                  <History size={16} />
                  <span className="hidden sm:inline ml-2">Audit Log</span>
                </Link>
              </Button>

              <Button onClick={onInviteClick} size="sm">
                <Users size={16} />
                <span className="hidden sm:inline ml-2">Invite</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BoardHeader;