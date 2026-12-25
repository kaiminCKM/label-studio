import { PropTypes } from "prop-types";
import { getEnv } from "mobx-state-tree";
import { inject, observer } from "mobx-react";
import { useT } from "@humansignal/core";

import { ErrorMessage } from "../ErrorMessage/ErrorMessage";

export const TreeValidation = inject("store")(
  observer(({ store, errors }) => {
    useT();

    return (
      <div className="lsf-errors">
        {errors.map((error, index) => (
          <ErrorMessage key={`error-${index}`} error={getEnv(store).messages[error.error](error)} />
        ))}
      </div>
    );
  }),
);

TreeValidation.propTypes = {
  errors: PropTypes.array.isRequired,
};
