import { Horse } from '@/store/horses-store';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface HorseCardProps {
  horse: Horse;
}

export function HorseCard({ horse }: HorseCardProps) {
  const navigate = useNavigate();

  const calculateAge = (dob: string) => {
    if (!dob) return null;
    const birthDate = new Date(dob);
    const today = new Date();
    const years = today.getFullYear() - birthDate.getFullYear();
    const months = today.getMonth() - birthDate.getMonth();
    
    if (years === 0) {
      return `${months} months`;
    }
    return `${years} years`;
  };

  const age = horse.date_of_birth ? calculateAge(horse.date_of_birth) : null;

  return (
    <Card 
      className="overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-lg hover:scale-[1.02] group"
      onClick={() => navigate(`/horses/${horse._id}`)}
    >
      {/* Image */}
      <div className="aspect-[4/3] bg-muted relative overflow-hidden">
        {horse.image_url ? (
          <img
            src={horse.image_url}
            alt={horse.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => {
              e.currentTarget.src = `https://images.unsplash.com/photo-1553284965-83fd3e82fa5a?w=800&h=600&fit=crop`;
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Sparkles className="h-12 w-12 text-muted-foreground/30" />
          </div>
        )}
        <div className="absolute top-3 right-3">
          <Badge variant="secondary" className="bg-background/80 backdrop-blur-sm">
            {horse.sex}
          </Badge>
        </div>
      </div>

      {/* Content */}
      <CardContent className="p-4 space-y-3">
        <div>
          <h3 className="text-lg font-semibold text-foreground">{horse.name}</h3>
          {horse.breed && (
            <p className="text-sm text-muted-foreground">{horse.breed}</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {horse.color && (
            <Badge variant="outline" className="text-xs">
              {horse.color}
            </Badge>
          )}
          {age && (
            <Badge variant="outline" className="text-xs gap-1">
              <Calendar className="h-3 w-3" />
              {age}
            </Badge>
          )}
        </div>

        <div className="pt-2 border-t flex justify-between items-center text-xs text-muted-foreground">
          <span>{horse.current_status}</span>
          {horse.registration_number && (
            <span>Reg: {horse.registration_number}</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
