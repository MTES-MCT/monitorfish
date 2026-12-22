import { Accent, Button, Icon, IconButton, Size } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import type { TooltipRenderProps } from 'react-joyride'

export function OnboardingTooltip({
  backProps,
  closeProps,
  index,
  isLastStep,
  primaryProps,
  size,
  skipProps,
  step,
  tooltipProps
}: TooltipRenderProps) {
  const hasBackButton = step.buttons.includes('back') && index > 0
  const hasPrimaryButton = step.buttons.includes('primary')

  return (
    <Wrapper {...tooltipProps} data-cy="position-replay-onboarding">
      <Header>
        {step.title && <Title>{step.title}</Title>}
        <IconButton
          accent={Accent.TERTIARY}
          aria-label={closeProps['aria-label']}
          Icon={Icon.Close}
          onClick={closeProps.onClick}
          size={Size.SMALL}
          title={closeProps.title}
        />
      </Header>
      <Content>{step.content}</Content>
      <Footer>
        <Progress>{`${index + 1} / ${size}`}</Progress>
        {!isLastStep && (
          <Button accent={Accent.TERTIARY} onClick={skipProps.onClick} size={Size.SMALL} title={skipProps.title}>
            Passer
          </Button>
        )}
        {hasBackButton && (
          <Button accent={Accent.SECONDARY} onClick={backProps.onClick} size={Size.SMALL} title={backProps.title}>
            Précédent
          </Button>
        )}
        {hasPrimaryButton && (
          <Button accent={Accent.PRIMARY} onClick={primaryProps.onClick} size={Size.SMALL} title={primaryProps.title}>
            {isLastStep ? 'Terminer' : 'Suivant'}
          </Button>
        )}
      </Footer>
    </Wrapper>
  )
}

const Wrapper = styled.div`
  background: ${p => p.theme.color.white};
  box-shadow: 0 3px 6px ${p => p.theme.color.slateGray};
  box-sizing: border-box;
  color: ${p => p.theme.color.gunMetal};
  display: flex;
  flex-direction: column;
  font-size: 13px;
  gap: 12px;
  padding: 12px 16px 16px;
  width: 340px;
`

const Header = styled.div`
  align-items: center;
  display: flex;
  justify-content: space-between;
`

const Title = styled.h2`
  color: ${p => p.theme.color.charcoal};
  font-size: 16px;
  font-weight: 500;
  line-height: 22px;
  margin: 0;
`

const Content = styled.div`
  line-height: 18px;
`

const Footer = styled.div`
  align-items: center;
  display: flex;
  gap: 8px;
  justify-content: flex-end;
`

const Progress = styled.span`
  color: ${p => p.theme.color.slateGray};
  font-size: 11px;
  margin-right: auto;
`
