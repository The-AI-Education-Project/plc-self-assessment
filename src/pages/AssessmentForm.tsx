import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { useNavigate, useLocation } from 'react-router-dom';
import { CheckCircle2, ChevronRight, Info } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

const UNIVERSAL_LOOKFORS = [
  "I understood the learning goal of this lesson or activity before I taught it.",
  "I could explain to a student why AI was used — or not used — in this lesson.",
  "Students knew what they were expected to think, produce, or decide.",
  "I noticed where students were engaged and where they weren't.",
  "I felt prepared enough to try this, even if it wasn't perfect."
];

const QUADRANTS = {
  Anchor: {
    title: "Anchor · Protecting Human Thinking",
    description: "The cognitive work belonged entirely to students — no AI involved.",
    colorClasses: "border-aiedu-navy bg-white ring-2 ring-aiedu-navy text-aiedu-navy",
    questions: [
      "Keeping AI out of this lesson was an intentional choice that served the learning goal.",
      "I could articulate why student thinking matters more than AI in this moment.",
      "Students did the core cognitive work independently or collaboratively — the thinking was theirs.",
      "I named for students which human skill we were practicing and why it matters in an AI world."
    ]
  },
  Deepen: {
    title: "Deepen · Human First, AI Second",
    description: "Students did their own thinking first, then AI entered to extend or refine it.",
    colorClasses: "border-aiedu-green bg-white ring-2 ring-aiedu-green text-aiedu-green",
    questions: [
      "Students generated their own thinking before interacting with AI.",
      "AI responded to what students created — not the other way around.",
      "I prompted students to evaluate or question AI output rather than just accept it.",
      "I modeled what it looks like to use AI as a thought partner, not a shortcut."
    ]
  },
  Streamline: {
    title: "Streamline · AI Handles the Low-Value Load",
    description: "AI handled something procedural or repetitive to free up time.",
    colorClasses: "border-aiedu-mandarin bg-white ring-2 ring-aiedu-mandarin text-aiedu-mandarin",
    questions: [
      "AI handled something repetitive or low-stakes — not the core learning.",
      "I named explicitly what AI was doing and why this was the right use.",
      "Students (or I) applied judgment before using anything AI produced.",
      "Students could articulate the difference between this use and 'letting AI do the thinking.'"
    ]
  },
  Transform: {
    title: "Transform · AI Enables Something New",
    description: "Students acted as directors for something genuinely new AI made possible.",
    colorClasses: "border-aiedu-purple bg-white ring-2 ring-aiedu-purple text-aiedu-purple",
    questions: [
      "Something genuinely happened in this lesson that couldn't have before.",
      "Students led the thinking — AI expanded what was possible, not what was required.",
      "Students understood what was different about this experience.",
      "The human learning goal stayed central; AI was the vehicle, not the point."
    ]
  }
};

const REFLECTIONS = [
  "Which quadrant did your lesson or activity target? Did it actually land there?",
  "What would a student say they did in this lesson?",
  "Where do you feel most confident in your AI Readiness teaching? Where do you want to grow?",
  "What's one thing you'd do differently next time?",
  "What uniquely human skill did this lesson ask students to practice? How did you make that visible to them?",
  "What is one take away or next step you want to carry into your future instruction?",
  "What is an area you need additional support with?"
];

const assessmentSchema = z.object({
  lessonName: z.string().min(1, 'Please enter the lesson name.'),
  quadrants: z.array(z.string()).min(1, 'Select at least one quadrant.'),
  universalLookFors: z.record(z.string(), z.string()),
  quadrantLookFors: z.record(z.string(), z.record(z.string(), z.string())),
  reflections: z.record(z.string(), z.string())
});

type FormValues = z.infer<typeof assessmentSchema>;

export default function AssessmentForm() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isEmbed = new URLSearchParams(location.search).get('embed') === 'true';

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const { register, handleSubmit, formState: { errors }, watch, control } = useForm<FormValues>({
    resolver: zodResolver(assessmentSchema),
    defaultValues: {
      lessonName: '',
      quadrants: [],
      universalLookFors: {},
      quadrantLookFors: {},
      reflections: {}
    }
  });

  const selectedQuadrants = watch('quadrants') || [];

  const onSubmit = async (data: FormValues) => {
    if (!user || !profile) return;

    const allUniversalAnswered = UNIVERSAL_LOOKFORS.every((_, i) => !!data.universalLookFors[String(i)]);
    if (!allUniversalAnswered) {
      alert('Please rate all Universal Look-For questions before submitting.');
      return;
    }
    for (const quad of data.quadrants) {
      const qData = data.quadrantLookFors[quad] ?? {};
      const expected = QUADRANTS[quad as keyof typeof QUADRANTS]?.questions.length ?? 0;
      if (Object.values(qData).filter(Boolean).length < expected) {
        alert(`Please rate all look-for questions for the "${quad}" quadrant before submitting.`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('submissions').insert({
        user_id: user.id,
        plc_id: profile.plc_id || null,
        lesson_name: data.lessonName.trim(),
        quadrants: data.quadrants,
        universal_look_fors: data.universalLookFors,
        quadrant_look_fors: data.quadrantLookFors,
        reflections: data.reflections,
      });

      if (error) throw error;

      setIsSuccess(true);
      setTimeout(() => {
        if (!isEmbed) navigate('/');
        else {
          setIsSuccess(false);
          window.location.reload();
        }
      }, 3000);
    } catch (error) {
      console.error('Error submitting assessment:', error);
      alert('There was an error saving your assessment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderRatingGroup = (namePrefix: string, question: string) => (
    <div key={question} className="border-b border-gray-100 last:border-b-0 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <p className="text-sm text-gray-800 font-medium md:flex-1">{question}</p>
      <div className="flex gap-2">
        {['Not Yet', 'Getting There', 'Consistent'].map(rating => (
          <label key={rating} className="flex-1 text-center cursor-pointer">
            <Controller
              name={`${namePrefix}` as any}
              control={control}
              render={({ field }) => (
                <div className={cn(
                  "px-3 py-2 text-xs font-medium border rounded-md transition-colors",
                  field.value === rating
                    ? "bg-aiedu-gray border-aiedu-navy text-aiedu-navy"
                    : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700"
                )}>
                  <input
                    type="radio"
                    className="hidden"
                    value={rating}
                    onChange={() => field.onChange(rating)}
                    checked={field.value === rating}
                  />
                  {rating}
                </div>
              )}
            />
          </label>
        ))}
      </div>
    </div>
  );

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-10 h-10 text-green-600" />
        </motion.div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Assessment Submitted!</h2>
        <p className="text-gray-500">{isEmbed ? "You can now submit another response." : "Redirecting to your history..."}</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <header className="border-b border-gray-200 pb-6 mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Activity Self-Assessment</h1>
        <p className="mt-2 text-sm text-gray-500">
          After teaching an AI Readiness lesson or activity, use this to reflect on your facilitation and what students experienced.
        </p>
      </header>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-12">
        {/* Lesson Name */}
        <section className="bg-white p-6 rounded-xl border border-gray-200">
          <label className="block text-sm font-bold text-gray-900 mb-2">
            Lesson or Activity Name <span className="text-red-500">*</span>
          </label>
          <input
            {...register('lessonName')}
            type="text"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-aiedu-blue focus:border-aiedu-blue transition-colors bg-gray-50"
            placeholder="e.g. AI Ethics in Secondary Education"
          />
          {errors.lessonName && <p className="mt-1.5 text-sm text-red-600">{errors.lessonName.message}</p>}
        </section>

        {/* Universal Look-Fors */}
        <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="bg-gray-50 p-4 sm:px-6 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900">Universal Look-Fors</h2>
            <p className="text-sm text-gray-500">Apply to any quadrant.</p>
          </div>
          <div className="p-4 sm:px-6">
            {UNIVERSAL_LOOKFORS.map((q, i) => renderRatingGroup(`universalLookFors.${i}`, q))}
          </div>
        </section>

        {/* Quadrant Selection */}
        <section className="bg-white rounded-xl border border-aiedu-aqua overflow-hidden ring-1 ring-aiedu-gray">
          <div className="bg-aiedu-gray p-4 sm:px-6 border-b border-aiedu-aqua flex items-start gap-3">
            <Info className="w-5 h-5 text-aiedu-navy shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-bold text-aiedu-navy">Find Your Quadrant</h2>
              <p className="text-sm text-aiedu-blue mt-1">Which quadrant did your lesson focus on? Select all that apply.</p>
            </div>
          </div>
          <div className="p-4 sm:px-6 grid md:grid-cols-2 gap-4 bg-white">
            {Object.keys(QUADRANTS).map((quad) => (
              <label key={quad} className={cn(
                "border rounded-xl p-4 cursor-pointer transition-colors relative flex items-start",
                selectedQuadrants.includes(quad) ? (QUADRANTS as any)[quad].colorClasses : "border-gray-200 hover:border-aiedu-aqua"
              )}>
                <div className="flex h-6 items-center mr-3 mt-0.5 shrink-0">
                  <input
                    type="checkbox"
                    value={quad}
                    {...register('quadrants')}
                    className="h-4 w-4 rounded border-gray-300 text-aiedu-navy focus:ring-aiedu-navy"
                  />
                </div>
                <div>
                  <span className="block text-sm font-bold text-gray-900">{quad}</span>
                  <span className="block text-xs text-gray-500 mt-1 leading-relaxed">{(QUADRANTS as any)[quad].description}</span>
                </div>
              </label>
            ))}
          </div>
          {errors.quadrants && <p className="px-6 pb-4 text-sm text-red-600">{errors.quadrants.message}</p>}
        </section>

        {/* Dynamic Quadrant Questions */}
        <AnimatePresence mode="popLayout">
          {selectedQuadrants.map((quad) => (
            <motion.section
              key={quad}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden"
            >
              <div className="bg-gray-50 p-4 sm:px-6 border-b border-gray-200">
                <h2 className="text-lg font-bold text-gray-900">{(QUADRANTS as any)[quad].title}</h2>
              </div>
              <div className="p-4 sm:px-6">
                {(QUADRANTS as any)[quad].questions.map((q: string, i: number) =>
                  renderRatingGroup(`quadrantLookFors.${quad}.${i}`, q)
                )}
              </div>
            </motion.section>
          ))}
        </AnimatePresence>

        {/* Reflections */}
        <section className="bg-white p-4 sm:p-6 rounded-xl border border-gray-200 space-y-6">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-gray-900">Reflection</h2>
            <p className="text-sm text-gray-500 mt-1">Use these prompts to go deeper — alone or with your PLC.</p>
          </div>
          {REFLECTIONS.map((q, i) => (
            <div key={i}>
              <label className="block text-sm font-semibold text-gray-900 mb-2">{q}</label>
              <textarea
                {...register(`reflections.${i}`)}
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-aiedu-blue focus:border-aiedu-blue transition-colors bg-white text-sm"
              />
            </div>
          ))}
        </section>

        <div className="pt-6 border-t border-gray-200 flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center px-8 py-4 border border-transparent text-sm font-bold rounded-xl text-white bg-aiedu-navy hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-aiedu-navy disabled:opacity-50 transition-colors shadow-sm"
          >
            {isSubmitting ? 'Saving...' : 'Submit Assessment'}
            {!isSubmitting && <ChevronRight className="ml-2 w-5 h-5 -mr-1" />}
          </button>
        </div>
      </form>
    </div>
  );
}
