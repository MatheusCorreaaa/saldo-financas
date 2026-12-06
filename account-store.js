'use strict';

function createAccountStore(client) {
  const table = () => client.from('saldo_account_data');

  return {
    async load(userId) {
      const { data, error } = await table().select('payload, version').eq('user_id', userId).maybeSingle();
      if (error) throw error;
      return data;
    },

    async save(userId, version, payload) {
      const query = version === null
        ? table().insert({ user_id: userId, payload })
        : table().update({ payload, version: version + 1 }).eq('user_id', userId).eq('version', version);
      const { data, error } = await query.select('version').maybeSingle();
      if (error?.code === '23505' || (!error && !data)) {
        throw Object.assign(new Error('Os dados da conta foram atualizados em outro dispositivo ou aba.'), { code: 'conflict' });
      }
      if (error) throw error;
      return data.version;
    }
  };
}

if (typeof module !== 'undefined') module.exports = { createAccountStore };
