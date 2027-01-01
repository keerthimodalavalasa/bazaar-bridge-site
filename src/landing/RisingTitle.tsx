import {useEffect, useRef, useState} from 'react';
import {Heading} from '@astryxdesign/core/Heading';

/** A section title that rises a little, once, when people get to it */
export function RisingTitle({children}: {children: string}) {
  const title = useRef<HTMLHeadingElement>(null);
  const [isSeen, setIsSeen] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(
      ([{isIntersecting}]) => {
        if (!isIntersecting) return;
        setIsSeen(true);
        seen.disconnect();
      },
      {rootMargin: '0px 0px -12% 0px'},
    );
    seen.observe(title.current!);
    return () => seen.disconnect();
  }, []);
  return (
    <Heading level={2} className={isSeen ? 'bb-title bb-rise bb-seen' : 'bb-title bb-rise'} ref={title}>{children}</Heading>
  );
}
