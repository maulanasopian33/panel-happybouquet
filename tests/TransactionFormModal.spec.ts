import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import TransactionFormModal from '../src/components/finance/TransactionFormModal.vue';

describe('TransactionFormModal', () => {
  it('mengirim metadata pencatatan transaksi yang diisi pengguna', async () => {
    const wrapper = mount(TransactionFormModal, {
      props: {
        isOpen: true,
        funds: [{ id: 4, name: 'Kas Utama', balance: 500000, fund_type: 'cash' }],
      },
    });

    await wrapper.find('#transaction-fund').setValue('4');
    await wrapper.find('#transaction-date').setValue('2026-12-30');
    await wrapper.find('#transaction-direction').setValue('debit');
    await wrapper.find('#transaction-amount').setValue('125000');
    await wrapper.find('#transaction-category').setValue('operasional');
    await wrapper.find('#transaction-method').setValue('transfer');
    await wrapper.find('#transaction-reference').setValue('INV-2026-12');
    await wrapper.find('#transaction-description').setValue('Pembelian perlengkapan');
    await wrapper.find('form').trigger('submit');

    expect(wrapper.emitted('success')?.[0]?.[0]).toMatchObject({
      fund_account_id: 4,
      transaction_date: '2026-12-30',
      type: 'debit',
      amount: 125000,
      category: 'operasional',
      payment_method: 'transfer',
      reference_number: 'INV-2026-12',
      description: 'Pembelian perlengkapan',
    });
  });
});
