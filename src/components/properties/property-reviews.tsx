'use client';

import { useState } from 'react';
import { Star, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePropertyReviews, useCreateReview, useRespondToReview } from '@/hooks/use-reviews';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils';

interface PropertyReviewsProps {
  propertyId: string;
  ownerId: string;
}

function StarRating({ value, onChange, readonly = false }: { value: number; onChange?: (v: number) => void; readonly?: boolean }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(star)}
          onMouseEnter={() => !readonly && setHover(star)}
          onMouseLeave={() => setHover(0)}
          className={cn('p-0', readonly ? 'cursor-default' : 'cursor-pointer')}
        >
          <Star className={cn(
            'h-5 w-5 transition-colors',
            (hover || value) >= star
              ? 'fill-yellow-400 text-yellow-400'
              : 'text-gray-300'
          )} />
        </button>
      ))}
    </div>
  );
}

export function PropertyReviews({ propertyId, ownerId }: PropertyReviewsProps) {
  const { user } = useAuthStore();
  const { data } = usePropertyReviews(propertyId);
  const createReview = useCreateReview();
  const respondToReview = useRespondToReview();

  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  // Owner response state
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [responseText, setResponseText] = useState('');

  const isOwner = user?.id === ownerId || user?.role === 'admin';
  const isRenter = user?.role === 'renter';
  const hasReviewed = data?.reviews.some((r) => r.user_id === user?.id);

  const handleSubmitReview = () => {
    if (rating === 0) return;
    createReview.mutate(
      { property_id: propertyId, rating, comment: comment || undefined },
      { onSuccess: () => { setShowForm(false); setRating(0); setComment(''); } }
    );
  };

  const handleSubmitResponse = (reviewId: string) => {
    if (!responseText.trim()) return;
    respondToReview.mutate(
      { reviewId, response: responseText },
      { onSuccess: () => { setRespondingTo(null); setResponseText(''); } }
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CardTitle>Reviews</CardTitle>
            {data && data.total > 0 && (
              <div className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span className="text-sm font-semibold">{data.average_rating}</span>
                <span className="text-sm text-muted-foreground">({data.total})</span>
              </div>
            )}
          </div>
          {isRenter && !hasReviewed && !showForm && (
            <Button size="sm" variant="outline" onClick={() => setShowForm(true)}>
              Write a Review
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Review Form */}
        {showForm && (
          <div className="rounded-lg border p-4 space-y-3">
            <div className="space-y-1">
              <Label>Your Rating</Label>
              <StarRating value={rating} onChange={setRating} />
            </div>
            <div className="space-y-1">
              <Label>Comment (optional)</Label>
              <Textarea
                placeholder="Share your experience..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={() => { setShowForm(false); setRating(0); setComment(''); }}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSubmitReview} disabled={rating === 0 || createReview.isPending}>
                Submit Review
              </Button>
            </div>
          </div>
        )}

        {/* Reviews List */}
        {!data?.reviews.length && !showForm ? (
          <p className="text-sm text-muted-foreground">No reviews yet.</p>
        ) : (
          <div className="space-y-4">
            {data?.reviews.map((review) => (
              <div key={review.id} className="border-b pb-4 last:border-0 last:pb-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {review.user_avatar ? (
                      <img src={review.user_avatar} alt="" className="h-7 w-7 rounded-full object-cover" />
                    ) : (
                      <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
                        {review.user_name?.[0]}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-medium">{review.user_name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(review.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <StarRating value={review.rating} readonly />
                </div>

                {review.comment && (
                  <p className="mt-2 text-sm text-muted-foreground ml-9">{review.comment}</p>
                )}

                {/* Owner Response */}
                {review.owner_response && (
                  <div className="mt-3 ml-9 rounded-lg bg-muted/50 p-3">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Owner Response</p>
                    <p className="text-sm">{review.owner_response}</p>
                    {review.responded_at && (
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {new Date(review.responded_at).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                )}

                {/* Owner respond button */}
                {isOwner && !review.owner_response && (
                  respondingTo === review.id ? (
                    <div className="mt-3 ml-9 space-y-2">
                      <Textarea
                        placeholder="Write your response..."
                        value={responseText}
                        onChange={(e) => setResponseText(e.target.value)}
                        rows={2}
                      />
                      <div className="flex gap-2 justify-end">
                        <Button variant="outline" size="sm" onClick={() => { setRespondingTo(null); setResponseText(''); }}>
                          Cancel
                        </Button>
                        <Button size="sm" onClick={() => handleSubmitResponse(review.id)} disabled={!responseText.trim() || respondToReview.isPending}>
                          Reply
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setRespondingTo(review.id)}
                      className="mt-2 ml-9 flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <MessageSquare className="h-3 w-3" /> Respond
                    </button>
                  )
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
