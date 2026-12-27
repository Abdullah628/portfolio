import React, { useState, useEffect } from 'react';
import { CSSTransition, TransitionGroup } from 'react-transition-group';
import styled from 'styled-components';
import { navDelay, loaderDelay } from '@utils';
import { usePrefersReducedMotion } from '@hooks';
import HeroAgent from '../heroAgent';

const StyledHeroSection = styled.section`
  ${({ theme }) => theme.mixins.flexCenter};
  flex-direction: column;
  align-items: flex-start;
  min-height: 100vh;
  height: 100vh;
  padding: 0;
  position: relative;
  overflow: hidden;

  @media (max-height: 760px) and (min-width: 700px), (max-width: 1080px) {
    height: auto;
    padding-top: var(--nav-height);
  }

  h1 {
    margin: 0 0 30px 4px;
    color: var(--green);
    font-family: var(--font-mono);
    font-size: clamp(var(--fz-sm), 5vw, var(--fz-md));
    font-weight: 400;

    @media (max-width: 480px) {
      margin: 0 0 20px 2px;
    }
  }

  h3 {
    margin-top: 5px;
    color: var(--slate);
    line-height: 1;

    /* Beside the agent the headline needs a smaller size to stay on three lines. */
    @media (min-width: 1081px) {
      font-size: clamp(40px, 4.2vw, 58px);
    }
  }

  p {
    margin: 20px 0 0;
    max-width: 540px;
  }

  .email-link {
    ${({ theme }) => theme.mixins.bigButton};
    margin-top: 50px;
    max-width: 100%;
    white-space: normal;
    text-align: center;

    @media (max-width: 480px) {
      padding: 1rem 1.25rem;
      font-size: var(--fz-xs);

      &:hover,
      &:focus,
      &:focus-visible,
      &:active {
        transform: none;
        box-shadow: none;
      }
    }
  }
`;

const StyledHeroContent = styled.div`
  position: relative;
  z-index: 1;
`;

const StyledHeroLayout = styled.div`
  position: relative;
  z-index: 1;
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(320px, 1fr);
  align-items: center;
  gap: clamp(24px, 5vw, 72px);

  @media (max-width: 1080px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
`;

const StyledHeroVisual = styled.div`
  justify-self: end;
  width: min(500px, 100%);

  @media (max-width: 1080px) {
    justify-self: center;
    width: min(400px, 100%);
  }
`;

const Hero = () => {
  const [isMounted, setIsMounted] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) {
      return;
    }

    const timeout = setTimeout(() => setIsMounted(true), navDelay);
    return () => clearTimeout(timeout);
  }, []);

  const one = <h1>Hi, my name is</h1>;
  const two = <h2 className="big-heading">Abdullah.</h2>;
  const three = (
    <h3 className="big-heading">I design scalable, fault-tolerant software systems.</h3>
  );
  const four = (
    <>
      <p>
        I’m a software engineer focused on distributed systems, event-driven architecture, and
        production reliability. I build with strong API contracts, performance optimization,
        observability, and secure-by-design engineering, while selectively integrating AI where it
        improves system capability and developer velocity at{' '}
        <a href="https://octopi-digital.com/" target="_blank" rel="noreferrer">
          Octopi Digital LLC.
        </a>
      </p>
    </>
  );
  // const five = (
  //   <a
  //     className="email-link"
  //     href="https://ecommerce-store-76tn.onrender.com/"
  //     target="_blank"
  //     rel="noreferrer">
  //     Check out my Recent Work!
  //   </a>
  // );
  const five = (
    <a className="email-link" href="https://www.opsroi.com/" target="_blank" rel="noreferrer">
      Explore My Latest Software Product
    </a>
  );

  const items = [one, two, three, four, five];

  return (
    <StyledHeroSection>
      <StyledHeroLayout>
        <StyledHeroContent>
          {prefersReducedMotion ? (
            <>
              {items.map((item, i) => (
                <div key={i}>{item}</div>
              ))}
            </>
          ) : (
            <TransitionGroup component={null}>
              {isMounted &&
                items.map((item, i) => (
                  <CSSTransition key={i} classNames="fadeup" timeout={loaderDelay}>
                    <div style={{ transitionDelay: `${i + 1}00ms` }}>{item}</div>
                  </CSSTransition>
                ))}
            </TransitionGroup>
          )}
        </StyledHeroContent>

        <StyledHeroVisual>
          <HeroAgent />
        </StyledHeroVisual>
      </StyledHeroLayout>
    </StyledHeroSection>
  );
};

export default Hero;
