import React from 'react';
import { ChevronDown } from 'lucide-react';
import { Language } from '../types';

interface Props {
  selected: Language;
  onSelect?: (lang: Language) => void;
  disabled?: boolean;
}

export const LanguageSelector: React.FC<Props> = ({ selected, onSelect, disabled }) => {
  return (
    <div className={`relative flex items-center bg-white rounded-full px-4 py-2 shadow-sm border border-gray-100 ${disabled ? 'opacity-50' : ''}`}>
      <span className="text-dark font-medium mr-2">{selected}</span>
      <ChevronDown size={16} className="text-gray-400" />
    </div>
  );
};
