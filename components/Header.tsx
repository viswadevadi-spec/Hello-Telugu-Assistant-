import React from 'react';

export const Header: React.FC = () => {
  return (
    <div className="bg-gradient-to-r from-primary to-deep pt-safe pb-4 px-6 shadow-lg sticky top-0 z-40">
      <div className="flex justify-between items-center pt-4">
        <div>
          <h1 className="text-white text-2xl font-bold tracking-tight">Hello</h1>
          <p className="text-blue-100 text-xs opacity-90">Telugu Assistant</p>
        </div>
      </div>
    </div>
  );
};
