import styled from 'styled-components'

export const GearCategoryFields = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`

export const GearCategoryFieldRow = styled.div`
  display: flex;
  flex-direction: column;
`

export const GearCategoryFieldGroup = styled.div`
  align-items: flex-end;
  display: flex;
  flex-direction: row;
  gap: 8px;
  justify-content: flex-start;

  > div:last-child {
    white-space: nowrap;
    width: 152px;
  }
`
