import React from 'react';
import {
  BarChart3,
  Briefcase,
  Cloud,
  GraduationCap,
  Headphones,
  IdCard,
  Layers,
  Users,
} from 'lucide-react';
import { CorporateSystem } from '../../types/intranet';

interface SystemIconProps {
  iconKey: CorporateSystem['iconKey'];
  className?: string;
}

export const SystemIcon: React.FC<SystemIconProps> = ({ iconKey, className = 'h-5 w-5' }) => {
  switch (iconKey) {
    case 'users':
      return <Users className={className} />;
    case 'cloud':
      return <Cloud className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'id-card':
      return <IdCard className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'bar-chart':
      return <BarChart3 className={className} />;
    case 'graduation-cap':
      return <GraduationCap className={className} />;
    case 'headphones':
      return <Headphones className={className} />;
  }
};
