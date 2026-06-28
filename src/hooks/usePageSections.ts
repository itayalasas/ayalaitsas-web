/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from 'react';
import { neonDb } from '../lib/neonDatabase';

interface PageSection {
  id: string;
  section_key: string;
  title: string;
  subtitle: string | null;
  content: any;
  is_visible: boolean;
  display_order: number;
}

export function usePageSections() {
  const [sections, setSections] = useState<Record<string, PageSection>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void loadSections();
  }, []);

  const loadSections = async () => {
    try {
      const { data, error } = await neonDb.select<PageSection>('page_sections', {
        filters: [{ column: 'is_visible', op: 'eq', value: true }],
        order: { column: 'display_order', ascending: true },
      });

      if (error) throw error;

      const sectionsMap: Record<string, PageSection> = {};
      data?.forEach((section) => {
        sectionsMap[section.section_key] = section;
      });

      setSections(sectionsMap);
    } catch (error) {
      console.error('Error loading page sections:', error);
    } finally {
      setLoading(false);
    }
  };

  return { sections, loading };
}
